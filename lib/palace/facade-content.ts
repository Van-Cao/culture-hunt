import type { PalaceQuestion, QuestionText } from "./question-types";
export const FACADE_VERSION = "palace-facade-jigsaw-v1";
export const architectureSource = "https://dinhdoclap.gov.vn/kien-truc-dinh-doc-lap/";
export const historySource = "https://dinhdoclap.gov.vn/lich-su-dinh-doc-lap/";
export const screenSource = "https://vietnamarchi.vn/dinh-doc-lap-cau-chuyen-kien-truc-duoc-viet-bang-anh-sang-va-be-tong-4472.html";
export const gateSource = "https://btllang.mod.gov.vn/tin-tuc/tin-tong-hop/3529-ky-uc-nguoi-chi-huy-xe-tang-390-huc-do-cong-dinh-doc-lap.html";
// Centralized paths: replace with licensed higher-resolution photographs as needed.
export const facadeAssets = {
  front: "/images/palace/learning/facade.webp", screens: "/images/palace/learning/screens.webp",
  reference: "/images/palace-front/hanzi-reference.jpg", then: "/images/palace/learning/norodom.webp",
  gate: "/images/palace/learning/gate-1975.webp",
};
export const hanzi = [
  { glyph: "口", name: "Khẩu", meaning: { vi: "Khung lầu thượng tạo chữ Khẩu, gợi ý nghĩa giáo dục và tự do ngôn luận.", en: "The rooftop pavilion outlines Khau (mouth), associated with education and freedom of expression." } },
  { glyph: "中", name: "Trung", meaning: { vi: "Cột cờ xuyên qua khung lầu thượng tạo chữ Trung, gợi sự ngay thẳng, trung chính.", en: "The flagpole through the pavilion forms Trung (centre), expressing uprightness and integrity." } },
  { glyph: "三", name: "Tam", meaning: { vi: "Ba nét ngang gợi chữ Tam: Nhân, Minh, Võ — những phẩm chất gửi gắm vào công trình.", en: "Three horizontal lines form Tam (three), evoking humanity, wisdom and courage." } },
  { glyph: "王", name: "Vương", meaning: { vi: "Nét sổ nối ba nét ngang thành chữ Vương, gợi quyền lực và trách nhiệm lãnh đạo.", en: "A vertical joins three horizontals into Vuong (king), evoking authority and leadership." } },
  { glyph: "主", name: "Chủ", meaning: { vi: "Kỳ đài phía trên bổ sung nét chấm thành chữ Chủ, tượng trưng cho chủ quyền đất nước.", en: "The flag terrace adds a dot to form Chu (master), symbolising national sovereignty." } },
  { glyph: "興", name: "Hưng", meaning: { vi: "Ban công, mái hiên và hai cột hợp thành chữ Hưng, gửi gắm mong ước đất nước hưng thịnh.", en: "Balconies, the entrance canopy and two columns compose Hung (prosperity), a wish for a flourishing country." } },
] as const;
export const timeline: QuestionText[] = [
  { vi: "Khởi công Dinh Norodom", en: "Construction of Norodom Palace begins" },
  { vi: "Dinh cũ bị ném bom, hư hại nặng", en: "Bombing severely damages the old Palace" },
  { vi: "Khánh thành Dinh mới của KTS Ngô Viết Thụ", en: "Ngo Viet Thu’s new Palace is inaugurated" },
  { vi: "Xe tăng tiến vào Dinh ngày 30/4", en: "Tanks enter the Palace on 30 April" },
];
export const timelineYears = ["1868", "1962", "1966", "1975"];
const text = (vi: string, en: string): QuestionText => ({ vi, en });
const titles = [text("Xoay góc nhìn — Giải mã mật tự", "Shift your view — Reveal hidden characters"), text("Thử cân rèm hoa đá", "Weigh the bamboo-inspired screen"), text("Ngược dòng thời gian", "Travel through time"), text("Khớp bản tin lịch sử", "Complete the history bulletin")];
const explanations = [
  text("Sáu chữ Khẩu, Trung, Tam, Vương, Chủ, Hưng được gợi qua đường nét kiến trúc. Chữ Cát (吉) nằm ở mặt bằng tổng thể, không phải mặt đứng.", "The architecture evokes Khẩu, Trung, Tam, Vương, Chủ and Hưng. Cát (吉), meaning good fortune, belongs to the overall plan, not the façade."),
  text("Thanh thoát như trúc nhưng được đúc bằng bê tông! Theo mô tả của nhà điêu khắc Nguyễn Văn Thế được Vietnamarchi dẫn lại, một cấu kiện rèm cao khoảng 2,30 m, rộng 0,85 m và nặng khoảng 400 kg.", "Delicate as bamboo, yet cast in concrete! Vietnamarchi cites sculptor Nguyễn Văn Thế’s description of a screen element about 2.30 m high, 0.85 m wide and approximately 400 kg in weight."),
  text("1868 → 1962 → 1966 → 1975. Cùng một địa điểm, hai công trình và hơn một thế kỷ biến đổi. Kéo thanh Xưa–Nay để đối chiếu hai diện mạo.", "1868 → 1962 → 1966 → 1975. One site, two buildings and over a century of change. Move the Then–Now slider to compare their appearances."),
  text("Ngày 30/4/1975, xe tăng 390 húc đổ cổng chính Dinh Độc Lập. Phân biệt với xe 843 tiến đến cổng phụ trước đó.", "On 30 April 1975, tank 390 broke through the Palace’s main gate. Distinguish it from tank 843, which reached the side gate earlier."),
];
export const facadeQuestions: PalaceQuestion[] = titles.map((title, i) => ({
  id: `facade-jigsaw-${["hanzi", "bamboo", "timeline", "newspaper"][i]}`, bankVersion: FACADE_VERSION,
  sourceId: `facade-${i + 1}`, kind: (["alignment", "scale", "order", "match"] as const)[i],
  question: title, explanation: explanations[i],
  answers: i === 0 ? { vi: ["Chính diện"], en: ["Front-facing"] } : i === 1 ? { vi: ["Gỗ lim", "Bê tông đúc", "Nhôm rỗng", "Đá hoa cương"], en: ["Solid ironwood", "Cast concrete", "Hollow aluminium", "Granite slab"] } : i === 2 ? { vi: timeline.map(x => x.vi), en: timeline.map(x => x.en) } : { vi: ["30/4/1975", "390", "19/5/1975", "101"], en: ["30/4/1975", "390", "19/5/1975", "101"] },
  ...(i === 3 ? { prompts: { vi: ["Ngày", "Số hiệu xe tăng"], en: ["Date", "Tank number"] } } : {}),
  hint: [text("Đưa cả hai trục về gần chính diện.", "Bring both axes towards a front-facing view."), text("Vật liệu xây dựng quen thuộc; nặng hơn 300 kg, nhẹ hơn 500 kg.", "A familiar construction material; heavier than 300 kg, lighter than 500 kg."), text("Dinh cũ có trước vụ ném bom, rồi mới khánh thành Dinh mới.", "The old Palace predates the bombing; the new Palace opened afterwards."), text("Nhớ ngày 30 tháng 4 và chiếc xe húc đổ cổng chính.", "Recall 30 April and the tank that broke through the main gate.")][i],
  learning: { title, context: title, asset: ["facade", "facade", "norodom", "gate-1975"][i], caption: title, sourceUrl: i === 0 ? architectureSource : i === 1 ? screenSource : i === 2 ? historySource : gateSource },
}));
