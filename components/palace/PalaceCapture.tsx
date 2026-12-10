"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Camera,
  CameraOff,
  ImagePlus,
  LoaderCircle,
  ScanLine,
  Sparkles,
  Download,
  Check,
} from "lucide-react";
import {
  getCheckpoints,
  type Checkpoint,
  type CheckpointId,
} from "@/lib/palace/checkpoints";
import { useLanguage } from "@/components/UI/LanguageProvider";
import { useSpotlightStep } from "@/components/UI/SpotlightGuide";
import type { RecognitionFailure } from "./usePalaceJourney";
import { isRadioSourcePhoto } from "./SourceInfo";
import { SheetActions } from "./SheetActions";

type CaptureFailure = { code: "camera_blocked" | "camera_unavailable" | "too_large" | "bad_format" };
type RecoveryAction = "retake" | "retry" | "sample" | "viewSample" | "clue" | "replace" | "upload" | "back";

export default function PalaceCapture({
  checkpoint,
  artifact = false,
  busy,
  onAnalyze,
  failed = false,
  failure,
  retrySeconds = 0,
  preferSample = false,
  onPhotoChange,
  onBack,
}: {
  checkpoint: Checkpoint;
  artifact?: boolean;
  busy: boolean;
  onAnalyze: (photo: File | CheckpointId) => Promise<void>;
  failed?: boolean;
  failure?: RecognitionFailure | null;
  retrySeconds?: number;
  preferSample?: boolean;
  onPhotoChange?: () => void;
  onBack?: () => void;
}) {
  const { locale, t } = useLanguage();
  const [photo, setPhoto] = useState<File | CheckpointId | null>(null);
  const [preview, setPreview] = useState(checkpoint.photo);
  const [notice, setNotice] = useState("");
  const [camera, setCamera] = useState(false);
  const [opening, setOpening] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [localFailure, setLocalFailure] = useState<CaptureFailure | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const resultCard = useRef<HTMLElement>(null);
  const clue = useRef<HTMLParagraphElement>(null);
  const tips = useRef<HTMLDetailsElement>(null);
  const tipToggle = useRef<HTMLElement>(null);
  const mounted = useRef(true);
  const problem = localFailure ?? failure;
  const code = problem?.code ?? (retrySeconds > 0 ? "rate_limited" : null);
  const scanDisabled = busy || opening || retrySeconds > 0;
  useSpotlightStep(artifact || code ? null : {
    id: busy ? "recognizing-photo" : camera ? "capture-photo" : photo ? failed ? "retry-photo" : "identify-photo" : "choose-photo",
    target: busy ? '[data-spotlight="recognition-preview"]' : '[data-spotlight="photo-controls"]',
    focus: photo && !camera ? '[data-spotlight="identify-photo"]' : undefined,
    number: photo || busy ? 4 : 3, priority: 30,
    title: busy ? t("Đang đối chiếu ảnh của bạn", "Checking your photo") : camera ? t("Đưa trạm vào khung hình", "Frame this checkpoint") : photo ? failed ? t("Thử lại với một ảnh khác", "Try another photo") : t("Mở nhiệm vụ từ bức ảnh", "Unlock the task with your photo") : t("Chọn cách đưa ảnh vào", "Choose a photo source"),
    description: busy ? t("Hệ thống đang kiểm tra ảnh. Hãy chờ kết quả; nhiệm vụ chỉ mở khi ảnh khớp trạm này.", "The image is being checked. Tasks open only after the photo matches this checkpoint.") : camera ? notice || t("Giữ máy ổn định, lấy rõ dấu hiệu của trạm rồi bấm Chụp ảnh. Bạn vẫn có thể đổi sang ảnh mẫu.", "Keep the camera steady, frame the checkpoint’s features and choose Capture photo. You can also switch to a sample.") : photo ? failed ? t("Ảnh chưa được xác nhận cho trạm này. Chọn ảnh khác hoặc dùng ảnh mẫu, rồi thử nhận diện lại.", "This photo has not matched the checkpoint. Choose another photo or a sample, then try again.") : t("Ảnh đã sẵn sàng. Bấm Nhận diện địa điểm để kiểm tra và mở nhiệm vụ. Ảnh mẫu được ghi nhận là trải nghiệm mẫu.", "Your photo is ready. Choose Identify location to check it and open the tasks. Samples are recorded as a sample experience.") : notice || t("Chụp, tải ảnh JPG/PNG/WebP (tối đa 5 MB) hoặc dùng ảnh mẫu. Camera chỉ mở khi bạn chọn.", "Use the camera, upload JPG/PNG/WebP (up to 5 MB) or try a sample. The camera opens only when you choose it."),
    instruction: busy ? t("Chờ kết quả nhận diện", "Wait for the recognition result") : camera ? t("Bấm Chụp ảnh khi đã thấy rõ trạm", "Choose Capture photo when the checkpoint is clear") : photo ? t("Bấm Nhận diện địa điểm", "Choose Identify location") : t("Chọn một cách lấy ảnh trong vùng sáng", "Choose a photo source in the highlighted area"),
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(() => {
    if (camera && video.current) video.current.srcObject = stream.current;
  }, [camera]);
  useEffect(() => {
    if (!problem) return;
    navigator.vibrate?.(35);
    resultCard.current?.scrollIntoView({ block: "nearest" });
  }, [problem]);
  useEffect(
    () => () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function stopCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setCamera(false);
  }
  async function toggleCamera() {
    if (camera) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setLocalFailure({ code: "camera_unavailable" });
      return;
    }
    setOpening(true);
    setNotice("");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      if (!mounted.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      setCamera(true);
      setLocalFailure(null);
      onPhotoChange?.();
    } catch {
      if (mounted.current) setLocalFailure({ code: "camera_blocked" });
    } finally {
      if (mounted.current) setOpening(false);
    }
  }
  function chooseSample(id: CheckpointId, analyzeNow = artifact) {
    setLocalFailure(null);
    onPhotoChange?.();
    stopCamera();
    setPhoto(id);
    setPreview(artifact ? checkpoint.photo : getCheckpoints(locale).find((cp) => cp.id === id)!.photo);
    if (analyzeNow) void onAnalyze(id);
    setNotice(
      t(
        "Đã chọn ảnh mẫu.",
        "Sample photo selected.",
      ),
    );
  }
  function chooseFile(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setLocalFailure({ code: "too_large" });
      return;
    }
    if (!file.size || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setLocalFailure({ code: "bad_format" });
      return;
    }
    stopCamera();
    setLocalFailure(null);
    setPhoto(file);
    onPhotoChange?.();
    setPreview(URL.createObjectURL(file));
    setNotice("");
  }
  async function takePhoto() {
    if (!video.current?.videoWidth) {
      setNotice(
        t(
          "Camera đang khởi động, thử lại sau một chút.",
          "The camera is warming up. Try again shortly.",
        ),
      );
      return;
    }
    const canvas = document.createElement("canvas");
    const ratio = Math.min(
      1,
      1280 / Math.max(video.current.videoWidth, video.current.videoHeight),
    );
    canvas.width = Math.round(video.current.videoWidth * ratio);
    canvas.height = Math.round(video.current.videoHeight * ratio);
    const context = canvas.getContext("2d");
    if (!context) {
      setNotice(
        t(
          "Thiết bị chưa hỗ trợ chụp ảnh. Hãy tải ảnh lên.",
          "Capture is unavailable. Upload a photo instead.",
        ),
      );
      return;
    }
    context.drawImage(video.current, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (blob && mounted.current)
      chooseFile(new File([blob], "palace-camera.jpg", { type: "image/jpeg" }));
  }
  function retry() {
    if (!photo || scanDisabled) return;
    setLocalFailure(null);
    void onAnalyze(photo);
  }
  function showSample() {
    if (!tips.current) return;
    tips.current.open = true;
    tipToggle.current?.focus();
    tips.current.scrollIntoView({ block: "nearest" });
  }
  const upload = () => input.current?.click();
  const recoveryLabels: Record<RecoveryAction, string> = {
    retake: t("Chụp lại", "Retake photo"),
    retry: t("Thử lại", "Try again"),
    sample: t("Dùng ảnh mẫu", "Use sample photo"),
    viewSample: t("Xem ảnh mẫu", "View sample photo"),
    clue: t("Xem lại gợi ý", "Review clue"),
    replace: t("Chọn ảnh khác", "Choose another photo"),
    upload: t("Tải ảnh lên", "Upload photo"),
    back: t("Về bản đồ", "Back to map"),
  };
  const recoveryHandlers: Record<RecoveryAction, () => void> = {
    retake: toggleCamera,
    retry,
    sample: () => chooseSample(checkpoint.id, true),
    viewSample: showSample,
    clue: () => clue.current?.focus(),
    replace: upload,
    upload,
    back: () => onBack?.(),
  };
  const candidate = failure?.checkpointId
    ? getCheckpoints(locale).find((cp) => cp.id === failure.checkpointId)?.name
    : undefined;
  const fileHelp = t("Dùng ảnh JPG, PNG hoặc WebP tối đa 5 MB.", "Use a JPG, PNG, or WebP photo up to 5 MB.");
  const cards: Record<NonNullable<typeof code>, { title: string; message: string; hint?: string; actions: RecoveryAction[] }> = {
    no_match: {
      title: t("Chưa nhận ra địa điểm", "Location not identified"),
      message: t("Mình chưa nhận ra góc này. Hãy chụp lại để thấy rõ dấu hiệu của trạm.", "We couldn’t recognize this angle. Retake the photo so the checkpoint’s features are clear."),
      hint: checkpoint.clue,
      actions: ["retake", "viewSample", "sample"],
    },
    other_checkpoint: {
      title: t("Có vẻ là một điểm khác", "This looks like a different checkpoint"),
      message: candidate ? t(`Có vẻ đây là ${candidate}.`, `This looks like ${candidate}.`) : t("Ảnh có vẻ thuộc một điểm khác.", "The photo looks like a different checkpoint."),
      hint: t(`Điểm hiện tại: ${checkpoint.clue}`, `Current checkpoint: ${checkpoint.clue}`),
      actions: ["clue", "retake"],
    },
    ambiguous: {
      title: t("Cần thấy rõ toàn cảnh", "A wider view would help"),
      message: t("Ảnh hơi giống nhiều nơi. Đứng xa hơn để thấy toàn cảnh.", "The photo looks like several locations. Step back to capture the whole scene."),
      actions: ["retake"],
    },
    poor_photo: {
      title: t("Ảnh quá tối hoặc quá mờ", "The photo is too dark or too plain"),
      message: t("Chụp lại ở nơi đủ sáng và giữ máy thật vững để thấy rõ chi tiết.", "Retake it in good light and hold the phone steady so the details are clear."),
      actions: ["retake", "viewSample", "sample"],
    },
    too_large: {
      title: t("Ảnh hơi nặng", "This photo is too large"),
      message: fileHelp,
      actions: ["replace"],
    },
    bad_format: {
      title: t("Ảnh không đúng định dạng hoặc không đọc được", "Unsupported or unreadable photo"),
      message: fileHelp,
      actions: ["replace"],
    },
    rate_limited: {
      title: t("Bạn quét hơi nhanh", "You’re scanning too quickly"),
      message: retrySeconds > 0
        ? t(`Thử lại sau ${retrySeconds} giây.`, `Try again in ${retrySeconds} seconds.`)
        : t("Bạn có thể nhận diện lại ngay bây giờ.", "You can scan again now."),
      actions: ["retry"],
    },
    ai_unavailable: {
      title: t("Hệ thống đang bận", "Recognition is busy"),
      message: t("Thử lại, hoặc dùng ảnh mẫu để đi tiếp.", "Try again or use the sample photo to continue."),
      actions: ["retry", "sample"],
    },
    connection: {
      title: t("Mất kết nối", "Connection lost"),
      message: t("Ảnh vẫn còn đây, thử lại nhé.", "Your photo is still here. Try again."),
      actions: ["retry"],
    },
    camera_blocked: {
      title: t("Chưa mở được camera", "Couldn’t open the camera"),
      message: t("Trong cài đặt của trang, cho phép truy cập camera rồi mở lại camera.", "Allow camera access in this site’s settings, then open the camera again."),
      actions: ["upload", "sample"],
    },
    camera_unavailable: {
      title: t("Không thể mở camera trên trang này", "Camera unavailable on this page"),
      message: t("Mở trang qua kết nối an toàn (HTTPS) rồi cho phép camera trong cài đặt của trang.", "Open the page over a secure connection (HTTPS), then allow camera access in the site’s settings."),
      actions: ["upload", "sample"],
    },
    checkpoint_unavailable: {
      title: t("Trạm này chưa sẵn sàng", "This checkpoint isn’t ready"),
      message: t("Quay lại bản đồ để cập nhật hành trình và chọn trạm đang mở.", "Return to the map to refresh your journey and choose the open checkpoint."),
      actions: ["back"],
    },
  };
  const card = code && cards[code];
  const showSampleFirst = preferSample && code !== "checkpoint_unavailable";
  const samplePrompt = t(
    "Chưa nhận ra sau 2 lần thử, bạn có thể dùng ảnh mẫu để đi tiếp.",
    "Still no match after two tries. You can use the sample photo to continue.",
  );
  const recoveryActions: RecoveryAction[] = !card ? [] : showSampleFirst
    ? ["sample", ...card.actions.filter((action) => action !== "sample")]
    : card.actions;
  return (
    <div className="palace-capture">
      <div className="palace-capture-view palace-image-frame" data-spotlight="recognition-preview" data-radio-crop={!camera && isRadioSourcePhoto(preview) || undefined}>
        {camera ? (
          <video
            ref={video}
            autoPlay
            muted
            playsInline
            aria-label={t("Hình ảnh camera trực tiếp", "Live camera feed")}
          />
        ) : (
          <Image
            src={preview}
            alt={
              photo
                ? t("Ảnh đã chọn để nhận diện", "Selected recognition photo")
                : checkpoint.name
            }
            fill
            unoptimized={preview.startsWith("blob:")}
            sizes="(max-width: 700px) 100vw, 550px"
          />
        )}
        <span className="palace-capture-tag">
          {camera
            ? t("CAMERA TRỰC TIẾP", "LIVE CAMERA")
            : typeof photo === "string"
              ? t("ẢNH MẪU ĐÃ CHỌN", "SAMPLE SELECTED")
              : photo
                ? t("ẢNH CỦA BẠN", "YOUR PHOTO")
                : t("ẢNH MẪU", "SAMPLE PHOTO")}
        </span>
        <span className="palace-viewfinder" aria-hidden="true" />
        {busy && (
          <div className="palace-analyzing" role="status">
            <LoaderCircle aria-hidden="true" className="spin" size={32} />
            <strong>
              {t("Đang đối chiếu dấu vết…", "Matching your discovery…")}
            </strong>
            <span>
              {t(
                "Ảnh mới có thể cần thêm thời gian để phân tích.",
                "New photos may take a moment to analyze.",
              )}
            </span>
          </div>
        )}
      </div>
      <div className="palace-capture-copy">
        <span className="palace-overline">
          {t("MỞ NHIỆM VỤ TỪ BỨC ẢNH", "UNLOCK THE TASK WITH A PHOTO")}
        </span>
        <h2>{checkpoint.name}</h2>
        <p ref={clue} tabIndex={-1}>{checkpoint.clue}</p>
        {card && (
          <section className="palace-recognition-result" ref={resultCard} role="alert">
            <div className="palace-recognition-heading">
              <AlertCircle size={23} aria-hidden="true" />
              <h3>{card.title}</h3>
            </div>
            <p>{card.message}</p>
            {card.hint && <p>{card.hint}</p>}
            {showSampleFirst && (
              <p className="palace-sample-prompt">{samplePrompt}</p>
            )}
            <div className="palace-recovery-actions">
              {recoveryActions.map((action, index) => (
                <button
                  key={action}
                  type="button"
                  className={`palace-button${index === 0 ? "" : " palace-button-light"}`}
                  onClick={() => recoveryHandlers[action]()}
                  disabled={busy || opening || (action === "sample" && retrySeconds > 0) ||
                    (action === "retry" && (!photo || retrySeconds > 0))}
                >
                  {action === "sample" && <Sparkles size={18} aria-hidden="true" />}
                  {recoveryLabels[action]}
                </button>
              ))}
            </div>
          </section>
        )}
        <div className="palace-photo-controls" data-spotlight="photo-controls">
        {!card && showSampleFirst && <p className="palace-sample-prompt">{samplePrompt}</p>}
        {!card && <button
          className={`palace-button${preferSample ? "" : " palace-button-light"}`}
          onClick={() => chooseSample(checkpoint.id, artifact || preferSample)}
          disabled={scanDisabled}
        >
          <Sparkles aria-hidden="true" size={18} />
          {artifact || preferSample ? recoveryLabels.sample : t("Dùng ảnh mẫu của điểm này", "Use this checkpoint’s sample")}
        </button>}
        <div className="palace-capture-actions">
          <button onClick={toggleCamera} disabled={busy || opening}>
            {opening ? (
              <LoaderCircle aria-hidden="true" className="spin" size={18} />
            ) : camera ? (
              <CameraOff aria-hidden="true" size={18} />
            ) : (
              <Camera aria-hidden="true" size={18} />
            )}
            {camera
              ? t("Tắt camera", "Turn off camera")
              : t("Mở camera", "Open camera")}
          </button>
          <button
            onClick={upload}
            disabled={busy || opening}
          >
            <ImagePlus aria-hidden="true" size={18} />
            {t("Tải ảnh lên", "Upload photo")}
          </button>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          aria-label={t("Chọn ảnh checkpoint", "Choose a checkpoint photo")}
          onChange={(event) => {
            chooseFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <SheetActions hint={artifact && !camera && !photo && t("Chụp, tải lên hoặc dùng ảnh mẫu để tiếp tục.", "Take, upload, or use a sample photo to continue.")}>
        {camera ? (
          <button className="palace-button" onClick={takePhoto} disabled={busy}>
            <Camera aria-hidden="true" size={18} />
            {t("Chụp ảnh", "Capture photo")}
          </button>
        ) : (
          <button
            className={`palace-button${card || preferSample ? " palace-button-light" : ""}`}
            data-spotlight="identify-photo"
            onClick={retry}
            disabled={!photo || scanDisabled}
          >
            {busy ? (
              <LoaderCircle aria-hidden="true" className="spin" size={18} />
            ) : (
              <ScanLine aria-hidden="true" size={18} />
            )}
            {busy
              ? t("Đang đối chiếu…", "Matching…")
              : retrySeconds > 0 ? t(`Nhận diện lại sau ${retrySeconds} giây`, `Scan again in ${retrySeconds} seconds`)
              : artifact ? t("Xác thực hiện vật", "Verify artifact") : t("Nhận diện địa điểm", "Identify location")}
          </button>
        )}
        </SheetActions>
        </div>
        {!card && <p className="palace-inline-notice" role="status">
          {notice ||
            t(
              "Chưa có ảnh? Dùng bộ ảnh mẫu để trải nghiệm trọn hành trình.",
              "No photo yet? Use the reference kit to try the whole journey.",
            )}
        </p>}
        <button
          className="palace-text-button"
          onClick={() => setGallery(!gallery)}
          aria-expanded={gallery}
          disabled={busy}
        >
          {t("Xem và tải ảnh mẫu", "Browse and download sample photos")}
        </button>
        {!artifact && (
          <details className="palace-photo-tips" ref={tips}>
            <summary ref={tipToggle} tabIndex={0}>{t("Cách chụp dễ nhận ra", "How to take a recognizable photo")}</summary>
            <ul>
              <li>{t("Chọn nơi đủ sáng.", "Choose a well-lit spot.")}</li>
              <li>{t("Lùi lại để thấy toàn cảnh.", "Step back to capture the whole scene.")}</li>
              <li>{t("Chờ người đi qua để không che mất dấu hiệu của trạm.", "Wait for people to pass so they don’t block the checkpoint’s features.")}</li>
              <li>{t("Đứng thẳng và giữ máy cân bằng.", "Stand upright and keep the camera level.")}</li>
            </ul>
            <div className="station-source-frame">
              <Image src={checkpoint.photo} alt={checkpoint.name} width={480} height={320} sizes="(max-width: 700px) 90vw, 480px" />
            </div>
          </details>
        )}
      </div>
      {gallery && (
        <div className="palace-photo-kit">
          {(artifact ? [checkpoint] : getCheckpoints(locale)).map((cp) => (
            <div key={cp.id} className="station-source-frame">
              <button
                onClick={() => chooseSample(cp.id)}
                disabled={busy || opening || (artifact && retrySeconds > 0)}
                aria-label={`${t("Chọn ảnh mẫu", "Select sample")} ${cp.name}`}
              >
                <div className="palace-kit-photo palace-image-frame" data-radio-crop={isRadioSourcePhoto(cp.photo) || undefined}>
                  <Image src={cp.photo} alt={cp.name} width={180} height={120} />
                </div>
                <span>
                  {cp.name}
                  {photo === cp.id && <Check aria-hidden="true" size={14} />}
                </span>
              </button>
              <a href={cp.photo} download={`culture-hunt-${cp.id}.webp`}>
                <Download aria-hidden="true" size={13} />
                {t("Tải ảnh", "Download photo")}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
