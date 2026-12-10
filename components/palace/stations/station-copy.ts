import type { StationCheckpointId } from "@/lib/palace/stations/types";
// Presentation copy only; scoring and historical source content remain unchanged.
export const stationCopy: Record<StationCheckpointId, { title: [string, string]; prompt: [string, string] }[]> = {
  reception: [
    { title: ["Lối vào sảnh chính.", "Into the main hall."], prompt: ["Từ cửa chính, Phòng Khánh tiết nằm ở đâu so với cầu thang?", "Where is the Reception Hall in relation to the central stairs?"] },
    { title: ["Không gian đón khách.", "A room for gathering."], prompt: ["Sảnh này đón được khoảng bao nhiêu khách?", "About how many guests can this hall hold?"] },
    { title: ["Ánh sáng gọi tên.", "Name the light."], prompt: ["Hai hình gợi ý hiện vật nào trong phòng?", "Which object in the hall do these two clues suggest?"] },
    { title: ["Nét bút Quốc Tổ.", "The ancestor’s brushstroke."], prompt: ["Vua Hùng đang viết gì? Chọn chi tiết trong tranh để trả lời.", "What is King Hùng writing? Select a detail in the painting to answer."] },
  ],
  cabinet: [
    { title: ["Bàn họp kín.", "Behind closed doors."], prompt: ["Trên bàn có bao nhiêu micro cố định?", "How many fixed microphones are on the table?"] },
    { title: ["Trật tự quyền lực.", "The order of power."], prompt: ["Cách xếp chỗ ngồi phản ánh điều gì?", "What does the seating plan reflect?"] },
    { title: ["Chiếc bàn bầu dục.", "The oval table."], prompt: ["Bàn có bao nhiêu ghế? Cách xếp ghế có ý nghĩa gì?", "How many chairs are there, and why are they arranged this way?"] },
    { title: ["Thời khắc 30/4/1975.", "A moment in April 1975."], prompt: ["Chọn giờ trình diện và sự kiện xảy ra cùng lúc.", "Choose the scheduled hour and its event."] },
  ],
  rooftop: [
    { title: ["Chân dung một phi công.", "A pilot’s portrait."], prompt: ["Trượt các ô cạnh ô trống để ghép lại chân dung, theo thứ tự 1–8.", "Slide tiles beside the empty space to restore the portrait in order 1–8."] },
    { title: ["Phi vụ sáng 8/4/1975.", "The mission of 8 April."], prompt: ["Theo kế hoạch, phi công Nguyễn Thành Trung định ném bao nhiêu quả bom vào Dinh Độc Lập? Chốt con trỏ ở số bạn chọn.", "According to his plan, how many bombs did pilot Nguyễn Thành Trung intend to drop on the Independence Palace? Stop the cursor on your choice."] },
    { title: ["Hành trình của hiện vật.", "The aircraft’s journey."], prompt: ["Dựa vào mốc năm, mở sáu thẻ theo thứ tự lịch sử.", "Use the dates to reveal six cards in historical order."] },
    { title: ["Hiện vật trên mái Dinh.", "An aircraft on the roof."], prompt: ["Ghép bốn mảnh ảnh để lộ ra hiện vật.", "Assemble the four tiles to reveal the object."] },
  ],
  bunker: [
    { title: ["Cửa hầm", "Bunker door"], prompt: ["Tìm ba con số trên bản vẽ để mở khóa cửa hầm.", "Find three numbers on the blueprint to unlock the bunker door."] },
    { title: ["Đường hầm", "Tunnel"], prompt: ["Kéo thước dây dọc đường hầm để đo chiều dài.", "Drag the tape along the tunnel to measure its length."] },
    { title: ["Đường truyền khẩn cấp.", "The emergency transmission."], prompt: ["Giải mã tín hiệu Morse để biết thiết bị cần tìm.", "Decode the Morse signal to learn which device to find."] },
    { title: ["Tín hiệu từ lòng đất.", "Signals from underground."], prompt: ["Tìm và chụp chiếc máy vô tuyến điện quân sự.", "Find and photograph the military radio."] },
  ],
};
