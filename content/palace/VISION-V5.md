# Independence Palace Vision Model v5

`palace-v5` (`palace-v5-s320`, `yolo26s-cls.pt`, `320x320` RGB full-frame) is the active vision classification model for Dinh Độc Lập (Independence Palace), trained and audited on verified photos collected from `https://dinhdoclap.gov.vn`, the official VR360 tour (`https://thamquanvr360.dinhdoclap.gov.vn/`), Wikimedia Commons, Flickr, and travel photography blogs.

## Checkpoints & Negative Policy
The model predicts 6 classes (`bunker`, `cabinet`, `facade`, `reception`, `rooftop`, `other`) with conservative abstention (`min_probability = 0.85`, `min_margin = 0.50`) frozen on an unseen validation split (`n = 48`) prior to opening the final test holdout:
- **`bunker`** strictly designates the Teletypewriter Section (`BAN VIỄN ẤN`) in the basement bunker.
- **Basement non-target rooms & hallways** (Fixed Receiving Site radio rooms, Telephone Switchboard desks, President's War/Operations Command map rooms, Spare Radio Station, Basement Kitchen, President's Basement Bedroom, concrete basement corridors) are strictly labeled `other` (`basement_corridor` / `basement_lookalike`) and rejected (`unknown`).
- Confidence scores are raw softmax scores, not calibrated probabilities.

## Split & Leakage Guarantee
All splits (`train`, `val`, `test`, `regression_v3_test`) were frozen in `content/palace/vision-v5-split.json` (`fingerprint = f7ffdefe004b`) using author-normalized union-find + exact pixel SHA-256 + near-duplicate (`dHash <= 5` and `pHash <= 7`) connected-group partitioning:
- `train`: `1,449` images across `366` connected groups (`bunker = 47`, `cabinet = 56`, `reception = 62`, `rooftop = 142`, `facade = 216`, `other = 926`, balanced to `min_class_samples = 220` per checkpoint during training)
- `val` (100% unseen groups): `48` images across `39` groups (`bunker = 6`, `cabinet = 5`, `reception = 5`, `rooftop = 7`, `facade = 7`, `other = 18` incl. `6` `basement_corridor`, `12` `basement_lookalike`) — **100.00% (`48/48`) accuracy**, `0` corridor false accepts
- `test` (100% unseen independent groups): `172` distinct representative images across `66` groups (`bunker = 22`, `reception = 19`, `cabinet = 13`, `rooftop = 19`, `facade = 15`, `other = 84` incl. `24` `basement_corridor`, `29` `basement_lookalike`, `23` `interior_other`, `8` `exterior_other`)
- `regression_v3_test`: `72` items (incl. `web-baughman-25` -> `unknown` and `web-baughman-28` -> `bunker`)

## Evaluated Performance vs Active v3 (Fresh Unseen Test, `n = 172`)
| Metric | Active v3 Baseline | Palace v5 (`palace-v5-s320`) |
| --- | ---: | ---: |
| Raw 6-class Top-1 Accuracy | 87.21% | **92.44%** |
| Balanced Accuracy | 91.16% | **89.54%** |
| Macro-F1 | 0.8815 | **0.9191** |
| Checkpoint Top-1 Accuracy (`n = 88`) | 93.18% | **88.64%** |
| Checkpoint Mean Recall | 93.20% | **88.17%** |
| Bunker Raw Precision (`TP / Pred`) | 76.92% | **95.00%** |
| Bunker Raw Recall (`TP / Support`) | 90.91% | **86.36%** |
| Policy Accepted Precision (`min_p=0.85, margin=0.50`) | 92.77% (`77/83`) | **98.72%** (`77/78`) |
| Policy Positive Recall | 87.50% (`77/88`) | **87.50%** (`77/88`) |
| Policy Bunker Recall | 86.36% (`19/22`) | **86.36%** (`19/22`) |
| Policy `other` False Accept Rate | 7.14% (`6/84`) | **1.19%** (`1/84`) |
| Basement Corridor False Accepts (`n = 24`) | 0 / 24 | **0 / 24** |
| Basement Lookalike False Accepts (`n = 29`) | 3 / 29 | **0 / 29** |
