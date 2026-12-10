import { terminalStations } from "./terminal-configs";
// Typed station modules imported from the supplied JSON question sets.
import type { StationConfig, StationCheckpointId } from "./types";

const roomStations: Record<"reception" | "cabinet", StationConfig> = {
  "reception": {
    "stationId": "phong-khanh-tiet",
    "stationOrder": 2,
    "title": "Phòng Khánh Tiết",
    "subtitle": "Không gian tiếp đón chính thức tầng trệt",
    "xpReward": 150,
    "xpAwardPolicy": "once_per_station",
    "entryFlow": {
      "reuseFromStation": "mat-tien-dinh",
      "keepCameraAndSamplePhotoModal": true,
      "disableOnboardingSpotlightIfAlreadySeen": true,
      "hubLayout": "2x2_puzzle_cover",
      "coverImagePlaceholder": "/images/stations/phong-khanh-tiet/panorama.jpg"
    },
    "minigames": [
      {
        "pieceIndex": 1,
        "id": "pkt-m1-vi-tri",
        "pieceLabel": "01. Vị trí",
        "type": "choice_with_visual",
        "question": "Từ sảnh chính, Phòng Khánh tiết nằm ở đâu?",
        "assets": {
          "initialImage": "/images/stations/phong-khanh-tiet/m1-sanh-chinh.png",
          "successImage": "/images/stations/phong-khanh-tiet/m1-sanh-chinh-answer.png"
        },
        "options": [
          {
            "id": "A",
            "label": "Sau cầu thang giữa sảnh"
          },
          {
            "id": "B",
            "label": "Bên phải cầu thang"
          },
          {
            "id": "C",
            "label": "Bên trái cầu thang"
          },
          {
            "id": "D",
            "label": "Trên sân thượng"
          }
        ],
        "onWrong": {
          "message": "Chưa chính xác. Hãy quan sát khu vực cầu thang giữa sảnh trên sơ đồ nhé!",
          "visualAction": "highlight_staircase_zone",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Vị trí Phòng Khánh tiết",
          "body": "Đi qua cầu thang giữa sảnh, bạn sẽ thấy Phòng Khánh tiết ở phía sau. Nhìn từ sảnh, phòng Nội các ở bên phải, còn phòng Đại yến ở bên trái."
        }
      },
      {
        "pieceIndex": 2,
        "id": "pkt-m2-suc-chua",
        "pieceLabel": "02. Sức chứa",
        "type": "ruler_slider",
        "question": "Phòng Khánh tiết có thể đón khoảng bao nhiêu khách?",
        "config": {
          "min": 100,
          "max": 700,
          "step": 100,
          "initialValue": 300,
          "unit": "khách",
          "showIncrementButtons": true
        },
        "onWrong": {
          "firstWrongHint": "Nhiều hơn 400, ít hơn 600.",
          "defaultMessage": "Chưa đúng sức chứa rồi, hãy điều chỉnh lại thanh số nhé!",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Sức chứa 500 khách",
          "body": "Khoảng 500 khách. Đây là sức chứa của căn phòng dành cho những buổi lễ và cuộc họp đông người. Số ghế bạn thấy trong ảnh chỉ là một cách bố trí phòng."
        }
      },
      {
        "pieceIndex": 3,
        "id": "pkt-m3-duoi-hinh-bat-chu",
        "pieceLabel": "03. Hiện vật",
        "type": "rebus_word_input",
        "question": "Hai hình này gợi ý hiện vật nào trong phòng?",
        "assets": {
          "clueImages": [
            {
              "src": "/images/stations/phong-khanh-tiet/m3-den.png",
              "alt": "Một chiếc đèn"
            },
            {
              "src": "/images/stations/phong-khanh-tiet/m3-chum-nho.svg",
              "alt": "Một chùm nho"
            }
          ],
          "revealImage": "/images/stations/phong-khanh-tiet/m3-den-chum-pha-le.jpg"
        },
        "config": {
          "wordLengths": [
            3,
            4
          ],
          "ignoreDiacritics": true,
          "caseInsensitive": true
        },
        "onWrong": {
          "message": "Một quả nho, hay cả một ... nho?",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Hệ thống đèn chùm pha lê",
          "body": "Ngẩng lên, bạn sẽ thấy những cụm đèn pha lê phía trên căn phòng. Chạm vào ảnh để nhìn gần từng nhánh đèn.",
          "enableImageZoom": true
        }
      },
      {
        "pieceIndex": 4,
        "id": "pkt-m4-tranh-quoc-to",
        "pieceLabel": "04. Bức tranh",
        "type": "image_hotspot",
        "question": "Vua Hùng đang viết gì? Chạm vào chỗ có câu trả lời.",
        "assets": {
          "paintingImage": "/images/stations/phong-khanh-tiet/m4-viet-nam-quoc-to.jpg",
          "zoomedAnswerImage": "/images/stations/phong-khanh-tiet/m4-van-lang-zoom.jpg"
        },
        "config": {
          "enableZoomPan": true,
          "hotspotNote": "Vùng chữ cổ 'Văn Lang' nằm trên mặt bàn/cuộn giấy ở phần dưới bên phải nhân vật Vua Hùng (tọa độ % có thể tinh chỉnh lại đúng theo ảnh thật).",
          "revealLabel": "Văn Lang",
          "mobileFallbackChoices": [
            {
              "id": "van-lang-text",
              "label": "Phần chữ cổ bên dưới (Văn Lang)",
              "cropImage": "/images/stations/phong-khanh-tiet/m4-crop-chu.jpg"
            },
            {
              "id": "artist-seal",
              "label": "Con dấu triện đỏ của họa sĩ",
              "cropImage": "/images/stations/phong-khanh-tiet/m4-crop-dau.jpg"
            },
            {
              "id": "frame-soldiers",
              "label": "Khung tranh và đoàn quân",
              "cropImage": "/images/stations/phong-khanh-tiet/m4-crop-khung.jpg"
            }
          ]
        },
        "onWrong": {
          "message": "Nhìn theo đầu bút và hướng mắt Vua Hùng xuống phần chữ cổ phía trước nhé.",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Bức tranh “Việt Nam Quốc Tổ”",
          "body": "Hai chữ “Văn Lang”. Họa sĩ Trọng Nội vẽ vua Hùng đang viết tên nước. Nếu nhìn kỹ sang góc trái tranh, bạn còn thấy dấu triện đỏ của họa sĩ."
        }
      }
    ],
    "completion": {
      "panoramaImage": "/images/stations/phong-khanh-tiet/panorama.jpg",
      "audioSrc": "/audio/stations/phong-khanh-tiet-story.mp3",
      "storyTitle": "Câu chuyện Phòng Khánh tiết",
      "storyParagraphs": [
        "Phòng khánh tiết Dinh Độc Lập là không gian tiếp đón chính thức được bố trí tại tầng trệt của công trình. Với diện tích rộng lớn lên đến 300m2, phòng được thiết kế theo phong cách kiến trúc tân cổ điển sang trọng. Căn phòng thuộc tòa Dinh hiện nay, do kiến trúc sư Ngô Viết Thụ thiết kế. Dinh được xây trên nền dinh cũ từ năm 1962 và khánh thành năm 1966.",
        "Ở đầu phòng treo bức Việt Nam Quốc Tổ. Nhìn từ xa, bạn có thể tưởng đây là một tấm tranh liền. Thật ra, tác phẩm dài 5,6 mét và được ghép từ tám tấm. Khi biết kinh phí của Dinh eo hẹp, họa sĩ Trọng Nội đã quyết định tặng bức tranh. Hãy nhìn sang góc trái: ông ký tên bằng cả chữ Hán lẫn chữ Việt, với một dấu triện đỏ ở giữa."
      ],
      "actions": {
        "listenStoryLabel": "Nghe câu chuyện",
        "continueLabel": "Tiếp tục"
      }
    },
    "checkpointId": "reception"
  },
  "cabinet": {
    "stationId": "phong-noi-cac",
    "stationOrder": 3,
    "title": "Phòng Nội Các",
    "subtitle": "Nơi diễn ra các cuộc họp cấp cao của chính quyền",
    "xpReward": 150,
    "xpAwardPolicy": "once_per_station",
    "entryFlow": {
      "reuseFromStation": "mat-tien-dinh",
      "keepCameraAndSamplePhotoModal": true,
      "disableOnboardingSpotlightIfAlreadySeen": true,
      "hubLayout": "2x2_puzzle_cover",
      "coverImagePlaceholder": "/images/stations/phong-noi-cac/panorama.jpg"
    },
    "minigames": [
      {
        "pieceIndex": 1,
        "id": "pnc-m1-dem-micro",
        "pieceLabel": "01. Quan sát",
        "type": "number_count_input",
        "question": "Tại mỗi vị trí ngồi trên bàn họp đều được trang bị thiết bị phục vụ các cuộc họp kín kéo dài hàng giờ. Hãy quan sát mặt bàn và cho biết: Trên bàn có tất cả bao nhiêu chiếc micro cố định?",
        "assets": {
          "observeImage": "/images/stations/phong-noi-cac/m1-ban-hop-micro.jpg",
          "markedAnswerImage": "/images/stations/phong-noi-cac/m1-ban-hop-10-micro-marked.jpg"
        },
        "config": {
          "min": 1,
          "max": 50,
          "enableImageZoom": true
        },
        "onWrong": {
          "message": "Đếm kĩ thêm bạn nhé",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Hệ thống 10 micro cố định",
          "body": "Hoàn toàn chính xác! Chiếc bàn bầu dục lớn được trang bị hệ thống 10 chiếc micro cố định hiện đại thời bấy giờ nhằm phục vụ các cuộc họp nội các quan trọng kéo dài hàng giờ."
        }
      },
      {
        "pieceIndex": 2,
        "id": "pnc-m2-cho-ngoi",
        "pieceLabel": "02. Quy ước",
        "type": "choice_with_visual",
        "question": "Khi bước vào một phòng họp cấp cao, cách sắp xếp chỗ ngồi quanh bàn thường phản ánh điều gì?",
        "assets": {
          "initialImage": "/images/stations/phong-noi-cac/m2-bo-cuc-phong.jpg"
        },
        "options": [
          {
            "id": "A",
            "label": "Thứ bậc, vai trò tham gia và cách điều phối cuộc thảo luận"
          },
          {
            "id": "B",
            "label": "Chiều cao cân nặng của từng thành viên tham dự"
          },
          {
            "id": "C",
            "label": "Thứ tự theo bảng chữ cái tên của các bộ"
          },
          {
            "id": "D",
            "label": "Số năm làm việc tại tòa nhà của từng người"
          }
        ],
        "onWrong": {
          "message": "Chưa đúng. Thử nhìn tổng thể cách kê bàn ghế trước mặt và nghĩ xem người điều hành sẽ nhìn về đâu.",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Trật tự và vai trò điều phối",
          "body": "Đúng. Trong các cuộc họp chính thức, vị trí ngồi luôn có quy ước riêng để giữ trật tự và điều phối (Tổng thống ngồi vị trí trung tâm/chủ tọa, tiếp theo là Phó Tổng thống, Thủ tướng và các Bộ trưởng)."
        }
      },
      {
        "pieceIndex": 3,
        "id": "pnc-m3-so-ghe-ban-bau-duc",
        "pieceLabel": "03. Bố trí",
        "type": "stepped_slider_choices",
        "question": "Trong phòng Nội các kê một chiếc bàn hình bầu dục lớn với bao nhiêu ghế đặt xung quanh, và cách bày trí này nhằm tạo ra điều gì giữa những người dự họp?",
        "assets": {
          "observeImage": "/images/stations/phong-noi-cac/m3-ban-bau-duc.jpg"
        },
        "steps": [
          {
            "stepIndex": 0,
            "id": "D",
            "value": 12,
            "shortLabel": "12 ghế",
            "description": "12 ghế – nhằm chỉ dành riêng cho các thành viên thường trực Nội các"
          },
          {
            "stepIndex": 1,
            "id": "B",
            "value": 24,
            "shortLabel": "24 ghế",
            "description": "24 ghế – nhằm phân chia rõ ranh giới giữa phe dân sự và quân đội"
          },
          {
            "stepIndex": 2,
            "id": "A",
            "value": 36,
            "shortLabel": "36 ghế",
            "description": "36 ghế – nhằm tạo sự hiểu biết lẫn nhau giữa các thành viên tham gia dự họp"
          },
          {
            "stepIndex": 3,
            "id": "C",
            "value": 48,
            "shortLabel": "48 ghế",
            "description": "48 ghế – nhằm phục vụ cả phóng viên báo chí ngồi dự thính quanh bàn"
          }
        ],
        "onWrong": {
          "message": "Hãy đếm lại số ghế trong phòng nhé!",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Bàn bầu dục 36 ghế",
          "body": "Chính xác! Chiếc bàn hình bầu dục lớn với 36 chiếc ghế đặt xung quanh không chỉ đáp ứng quy mô các phiên họp mà còn nhằm tạo không gian kết nối, sự hiểu biết lẫn nhau giữa các thành viên tham gia dự họp."
        }
      },
      {
        "pieceIndex": 4,
        "id": "pnc-m4-xoay-dong-ho-30-4",
        "pieceLabel": "04. Thời khắc",
        "type": "interactive_clock_event",
        "question": "Theo ghi nhận vào sáng ngày 30/4/1975, Nội các mới thành lập của Thủ tướng Vũ Văn Mẫu dự định trình diện Tổng thống vào lúc mấy giờ, và điều gì đã xảy ra đúng vào thời điểm đó?",
        "config": {
          "clockHours": [
            8,
            10,
            12
          ],
          "initialHour": 8,
          "snapToAllowedHours": true
        },
        "events": [
          {
            "id": "A",
            "hour": 10,
            "timeLabel": "10h sáng",
            "description": "Cùng lúc đài phát thanh phát đi lời kêu gọi đầu hàng của Tổng thống Dương Văn Minh"
          },
          {
            "id": "B",
            "hour": 8,
            "timeLabel": "8h sáng",
            "description": "Cùng lúc Hội đồng Tổng trưởng thông qua kế hoạch phòng thủ mới"
          },
          {
            "id": "C",
            "hour": 10,
            "timeLabel": "10h sáng",
            "description": "Cùng lúc bàn giao lại tòa nhà cho chính quyền mới"
          },
          {
            "id": "D",
            "hour": 12,
            "timeLabel": "12h trưa",
            "description": "Cùng lúc kết thúc phiên họp đầu tiên của Nội các mới"
          }
        ],
        "onWrong": {
          "message": "Chưa đúng rồi. Lật lại mốc sáng ngày 30/4/1975 và sự kiện phát đi trên đài phát thanh lúc đó nhé!",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "10h sáng ngày 30/4/1975",
          "body": "Chuẩn xác! Đúng 10h sáng ngày 30/4/1975 – thời điểm Nội các mới của Thủ tướng Vũ Văn Mẫu dự định trình diện – thì đài phát thanh phát đi lời kêu gọi đầu hàng của Tổng thống Dương Văn Minh."
        }
      }
    ],
    "completion": {
      "panoramaImage": "/images/stations/phong-noi-cac/panorama.jpg",
      "audioSrc": "/audio/stations/phong-noi-cac-story.mp3",
      "storyTitle": "Câu chuyện Phòng Nội các",
      "storyParagraphs": [
        "Phòng Nội các nằm ở vị trí bên phải cầu thang giữa sảnh tầng trệt Dinh Độc Lập. Đây là không gian diễn ra các cuộc họp quan trọng của Tổng thống và các thành viên Chính quyền VNCH để thảo luận, đưa ra các quyết định chính trị và quân sự.",
        "Điểm đặc biệt trong căn phòng là chiếc bàn bầu dục lớn ở chính giữa với 36 chiếc ghế đặt xung quanh cùng hệ thống 10 micro cố định phục vụ các cuộc họp kín. Cách bố trí ghế ngồi mang tính thứ bậc rõ rệt nhưng vẫn tạo sự kết nối, hiểu biết lẫn nhau giữa các thành viên dự họp.",
        "Sáng ngày 30/4/1975, Phòng Nội các đã chứng kiến thời khắc lịch sử trọng đại: đúng 10h sáng, thời điểm Nội các mới của Thủ tướng Vũ Văn Mẫu dự định trình diện Tổng thống thì đài phát thanh phát đi lời kêu gọi đầu hàng của Tổng thống Dương Văn Minh, khép lại phiên họp cuối cùng trước khi bàn giao chính quyền."
      ],
      "actions": {
        "listenStoryLabel": "Nghe câu chuyện",
        "continueLabel": "Tiếp tục"
      }
    },
    "checkpointId": "cabinet"
  }
} satisfies Record<"reception" | "cabinet", StationConfig>;

export const stations: Record<StationCheckpointId, StationConfig> = { ...roomStations, ...terminalStations };
