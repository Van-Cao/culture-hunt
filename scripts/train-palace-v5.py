"""Train Palace v5 YOLO classification model with balanced minority oversampling; validation selects weights."""
import argparse
from collections import Counter, defaultdict
from copy import copy
import hashlib
import json
from pathlib import Path

import torch
import torchvision.transforms as T
from ultralytics import YOLO
from ultralytics.data.dataset import ClassificationDataset
from ultralytics.models.yolo.classify import ClassificationTrainer, ClassificationValidator

ROOT = Path(__file__).resolve().parents[1]
WORK_PROJECT = ROOT / "output/yolo/palace-v5-work"


class RoomDataset(ClassificationDataset):
    """Full-frame RGB dataset matching serving resolution, with class-equalized sampling on train."""

    def __init__(self, root, args, augment=False, prefix="", names=None, min_class_samples=220, equalize_classes=True):
        super().__init__(root, args, augment, prefix, names)
        if augment and (equalize_classes or min_class_samples > 0):
            by_cls: dict[int, list] = defaultdict(list)
            for sample in self.samples:
                by_cls[int(sample[1])].append(sample)
            target = max(len(v) for v in by_cls.values()) if equalize_classes else int(min_class_samples)
            target = max(target, int(min_class_samples))
            balanced = []
            for cls_idx in sorted(by_cls):
                cls_samples = by_cls[cls_idx]
                if len(cls_samples) < target:
                    reps = (target + len(cls_samples) - 1) // len(cls_samples)
                    balanced.extend((cls_samples * reps)[:target])
                else:
                    balanced.extend(cls_samples[:target])
            self.samples = balanced

        size = int(args.imgsz)
        transforms = [T.Resize((size, size), interpolation=T.InterpolationMode.BILINEAR)]
        if augment:
            transforms.extend([
                T.RandomHorizontalFlip(p=0.5),
                T.RandomAffine(degrees=8, translate=(0.05, 0.05), scale=(0.90, 1.10), fill=114),
                T.ColorJitter(brightness=0.28, contrast=0.25, saturation=0.18, hue=0.02),
            ])
        transforms.append(T.ToTensor())
        if augment:
            transforms.append(T.RandomErasing(p=0.15, scale=(0.02, 0.08)))
        self.torch_transforms = T.Compose(transforms)


class RoomValidator(ClassificationValidator):
    """Validator selecting best checkpoint by macro-F1 and minimum checkpoint recall on validation."""

    def build_dataset(self, img_path):
        return RoomDataset(img_path, self.args, False, self.args.split, self.names, min_class_samples=0, equalize_classes=False)

    def get_stats(self):
        stats = super().get_stats()
        prediction = torch.cat(self.pred, 0)[:, 0]
        target = torch.cat(self.targets, 0)
        f1s = []
        recalls = []
        bunker_f1 = 0.0
        for index, name in self.names.items():
            tp = int(((prediction == index) & (target == index)).sum())
            fp = int(((prediction == index) & (target != index)).sum())
            fn = int(((prediction != index) & (target == index)).sum())
            f1 = 2 * tp / max(2 * tp + fp + fn, 1)
            f1s.append(f1)
            if name != "other":
                recalls.append(tp / max(tp + fn, 1))
            if name == "bunker":
                bunker_f1 = f1
        macro_f1 = sum(f1s) / max(len(f1s), 1)
        min_cp_recall = min(recalls) if recalls else 0.0
        stats["fitness"] = 0.6 * macro_f1 + 0.2 * bunker_f1 + 0.2 * min_cp_recall
        return stats


class RoomTrainer(ClassificationTrainer):
    """Classification trainer using balanced RoomDataset and RoomValidator."""

    min_class_samples = 220
    equalize_classes = True

    def build_dataset(self, img_path, mode="train", batch=None):
        is_train = mode == "train"
        min_samples = self.min_class_samples if is_train else 0
        return RoomDataset(
            img_path, self.args, is_train, mode, self.data["names"],
            min_class_samples=min_samples, equalize_classes=(is_train and self.equalize_classes),
        )

    def get_validator(self):
        return RoomValidator(self.test_loader, self.save_dir, args=copy(self.args), _callbacks=self.callbacks)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--name", default="palace-v5-s320")
    parser.add_argument("--base-weights", default="yolo26s-cls.pt")
    parser.add_argument("--image-size", type=int, default=320)
    parser.add_argument("--epochs", type=int, default=100)
    parser.add_argument("--patience", type=int, default=30)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--lr0", type=float, default=0.0003)
    parser.add_argument("--freeze", type=int, default=0)
    parser.add_argument("--min-class-samples", type=int, default=220)
    args = parser.parse_args()

    pointer = json.loads((ROOT / "datasets/palace/v5-dataset.json").read_text(encoding="utf-8"))
    folder = ROOT / pointer["folder"]
    if not torch.cuda.is_available():
        raise RuntimeError("Expected CUDA GPU")
    torch.set_num_threads(4)

    base_weights = ROOT / args.base_weights
    if not base_weights.exists():
        raise FileNotFoundError(f"Missing pretrained weights: {base_weights}")

    RoomTrainer.min_class_samples = int(args.min_class_samples)

    model = YOLO(str(base_weights))
    model.train(
        trainer=RoomTrainer,
        data=str(folder),
        device=0,
        epochs=args.epochs,
        patience=args.patience,
        imgsz=args.image_size,
        batch=args.batch,
        workers=0,
        optimizer="AdamW",
        lr0=args.lr0,
        lrf=0.05,
        cos_lr=True,
        warmup_epochs=3.0,
        weight_decay=0.001,
        freeze=args.freeze,
        dropout=0.25,
        seed=2026,
        deterministic=True,
        amp=False,
        project=str(WORK_PROJECT),
        name=args.name,
        exist_ok=True,
        plots=True,
    )
    best_path = Path(model.trainer.best)
    meta = {
        "run_name": args.name,
        "base_weights": args.base_weights,
        "dataset_folder": pointer["folder"],
        "dataset_fingerprint": pointer["fingerprint"],
        "image_size": args.image_size,
        "epochs": args.epochs,
        "patience": args.patience,
        "batch": args.batch,
        "lr0": args.lr0,
        "freeze": args.freeze,
        "min_class_samples": args.min_class_samples,
        "best_weights": best_path.relative_to(ROOT).as_posix(),
        "best_sha256": hashlib.sha256(best_path.read_bytes()).hexdigest(),
    }
    meta_path = WORK_PROJECT / args.name / "train-metadata.json"
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("Trained Palace v5 run:", json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
