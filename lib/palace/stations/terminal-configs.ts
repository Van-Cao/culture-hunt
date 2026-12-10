// Public gameplay configuration; grading keys live only on the server.
import type { StationConfig } from "./types";
export const terminalStations = {
  "rooftop": {
    "stationId": "truc-thang-tren-mai",
    "stationOrder": 4,
    "title": "Trực Thăng Trên Mái",
    "subtitle": "Sân thượng Dinh Độc Lập & dấu tích ngày 8/4/1975",
    "xpReward": 150,
    "xpAwardPolicy": "once_per_station",
    "audioEnabled": false,
    "entryFlow": {
      "reuseFromStation": "mat-tien-dinh",
      "keepCameraAndSamplePhotoModal": true,
      "disableOnboardingSpotlightIfAlreadySeen": true,
      "hubLayout": "2x2_puzzle_cover",
      "coverImagePlaceholder": "/images/stations/san-thuong/card-3-1966-rooftop-panorama.webp"
    },
    "minigames": [
      {
        "pieceIndex": 1,
        "id": "st-m1-sliding-puzzle",
        "pieceLabel": "01. Nhân vật",
        "type": "sliding_puzzle",
        "question": "Có dấu vết hiện lại tại hiện trường nơi bạn đang đứng. Hãy sắp xếp hình để cho người thực hiện sự kiện này xuất hiện.",
        "assets": {
          "puzzleImage": "/images/stations/san-thuong/m1-nguyen-thanh-trung.jpg",
          "fallbackNote": "Nếu chưa có ảnh chân dung phi công Nguyễn Thành Trung, dùng SafeStationImage hoặc placeholder có thể chơi được."
        },
        "config": {
          "gridSize": 3,
          "shuffleMoves": 6,
          "showReferenceThumbnail": true,
          "showDemoSolveButton": true
        },
        "knowledgeCard": {
          "title": "Trung úy phi công Nguyễn Thành Trung",
          "body": "Người thực hiện cuộc không kích lịch sử vào Dinh Độc Lập sáng ngày 8/4/1975 bằng máy bay tiêm kích F-5E, để lại dấu tích ngay trên sân thượng."
        },
        "onWrong": {
          "message": "Chưa đúng rồi. Hãy thử lại nhé!",
          "allowRetry": true
        }
      },
      {
        "pieceIndex": 2,
        "id": "st-m2-timing-pointer",
        "pieceLabel": "02. Số bom",
        "type": "timing_pointer_stop",
        "question": "Theo kế hoạch, phi công Nguyễn Thành Trung định ném bao nhiêu quả bom vào Dinh Độc Lập?",
        "config": {
          "values": [
            1,
            2,
            3,
            4,
            5,
            6
          ],
          "pointerMode": "oscillate_horizontal",
          "targetCenterLabel": "Dừng khi mũi tên chỉ đúng số ở giữa",
          "speedMsPerStep": 1050,
          "allowRetry": true
        },
        "onWrong": {
          "message": "Sai rồi! Hãy nhớ là con số này chỉ để vừa đủ để đánh thắng mà không tốn quá nhiều bom.",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Kế hoạch ném bom ngày 8/4/1975",
          "body": "Chuẩn luôn! Phi công Nguyễn Thành Trung dự định ném 2 quả bom tấn công Dinh Độc Lập và 2 quả còn lại nhắm vào Đại sứ quán Mỹ. Cuối cùng, phi công đã ném hết 4 quả xuống Dinh."
        }
      },
      {
        "pieceIndex": 3,
        "id": "st-m3-ordered-card-flip",
        "pieceLabel": "03. Dòng thời gian",
        "type": "ordered_card_flip",
        "question": "Lật các thẻ số theo đúng thứ tự từ 1 đến 6 để khôi phục dòng thời gian của chiếc trực thăng UH-1 trên nóc Dinh. Nếu lật sai thứ tự, toàn bộ thẻ sẽ úp lại!",
        "config": {
          "totalCards": 6,
          "shufflePositions": true,
          "wrongRevealDelayMs": 800,
          "resetAllOnWrongOrder": true
        },
        "cards": [
          {
            "order": 1,
            "timeLabel": "Năm 1959",
            "title": "Ra đời tại Mỹ",
            "description": "Hãng Bell Helicopter chính thức trang bị dòng trực thăng đa dụng UH-1 Iroquois (Huey) cho quân đội Mỹ.",
            "image": "/images/stations/san-thuong/bell-xh40-original.jpg"
          },
          {
            "order": 2,
            "timeLabel": "Năm 1962",
            "title": "Xuất hiện tại Việt Nam",
            "description": "Trực thăng UH-1 bắt đầu được Mỹ đưa vào sử dụng rộng rãi trên chiến trường miền Nam Việt Nam.",
            "image": "/images/stations/san-thuong/card-2-1962-vietnam.webp"
          },
          {
            "order": 3,
            "timeLabel": "1966 - 1975",
            "title": "Túc trực trên nóc Dinh",
            "description": "Sau khi Dinh Độc Lập mới khánh thành, một chiếc UH-1 luôn túc trực trên sân thượng tầng 3 để phục vụ Tổng thống VNCH Nguyễn Văn Thiệu di chuyển hoặc di tản.",
            "image": "/images/stations/san-thuong/card-3-1966-rooftop-panorama.webp"
          },
          {
            "order": 4,
            "timeLabel": "08/04/1975",
            "title": "Sự kiện ném bom sân thượng",
            "description": "Trung úy phi công Nguyễn Thành Trung lái tiêm kích F-5E ném bom trúng khu vực sân đáp, để lại hai khoanh tròn đỏ ghi dấu tích.",
            "image": "/images/stations/san-thuong/card-4-1975-bomb-mark.webp"
          },
          {
            "order": 5,
            "timeLabel": "30/04/1975",
            "title": "Thời khắc lịch sử",
            "description": "Xe tăng Quân Giải phóng tiến vào Dinh Độc Lập, kết thúc chiến dịch Hồ Chí Minh, chấm dứt vai trò phục vụ chế độ cũ của chiếc trực thăng này.",
            "image": "/images/stations/san-thuong/card-5-1975-tank.webp"
          },
          {
            "order": 6,
            "timeLabel": "Hiện nay",
            "title": "Hiện vật tại Hội trường Thống Nhất",
            "description": "Chiếc UH-1 được trưng bày cố định trên sân thượng Dinh Độc Lập để phục vụ du khách tham quan, tìm hiểu lịch sử.",
            "image": "/images/stations/san-thuong/card-6-present-uh1.webp"
          }
        ],
        "knowledgeCard": {
          "title": "Hành trình lịch sử của UH-1 trên nóc Dinh",
          "body": "Từ khi ra đời năm 1959 đến khi túc trực trên sân thượng Dinh Độc Lập và chứng kiến những thời khắc lịch sử tháng 4/1975, chiếc UH-1 nay trở thành hiện vật quen thuộc với du khách."
        },
        "onWrong": {
          "message": "Chưa đúng thứ tự. Hãy ghi nhớ vị trí rồi thử lại từ thẻ 1.",
          "allowRetry": true
        }
      },
      {
        "pieceIndex": 4,
        "id": "st-m4-aircraft-match-quiz",
        "pieceLabel": "04. Nhận diện",
        "type": "aircraft_jigsaw_quiz",
        "question": "Chiếc máy bay được trưng bày trên sân thượng Dinh Độc Lập thuộc loại nào?",
        "config": {
          "mode": "quick_2x2_reveal_then_select",
          "instruction": "Ghép nhanh 4 mảnh của bức ảnh hiện vật trên sân thượng, sau đó chọn đúng tên loại máy bay tương ứng."
        },
        "assets": {
          "targetAircraftImage": "/images/stations/san-thuong/card-6-present-uh1.webp"
        },
        "options": [
          {
            "id": "A",
            "label": "F-5E Tiger II"
          },
          {
            "id": "B",
            "label": "UH-1 Huey"
          },
          {
            "id": "C",
            "label": "MiG-21"
          },
          {
            "id": "D",
            "label": "B-52"
          }
        ],
        "onWrong": {
          "message": "Hãy chọn lại nhé!",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Trực thăng UH-1 Huey",
          "body": "Chính xác! Chiếc máy bay trưng bày trên sân thượng Dinh Độc Lập là trực thăng UH-1 Huey (Iroquois) do Mỹ chế tạo."
        }
      }
    ],
    "completion": {
      "panoramaImage": "/images/stations/san-thuong/card-3-1966-rooftop-panorama.webp",
      "storyTitle": "Hồ sơ Sân thượng Dinh Độc Lập",
      "storyParagraphs": [
        "Bạn đã khôi phục thành công hồ sơ cuộc không kích ngày 8/4/1975. Điều đặc biệt là dấu tích của sự kiện này vẫn được lưu giữ ngay trên sân thượng Dinh Độc Lập. Một mảnh bom còn mang chữ ký của chính phi công Nguyễn Thành Trung – người từng thực hiện cuộc không kích ấy.",
        "Không chỉ có mảnh bom, trên sân thượng Dinh Độc Lập còn lưu giữ hình ảnh chiếc trực thăng UH-1 – một dấu tích gợi nhắc về sự hiện diện của quân đội Mỹ và chính quyền Việt Nam Cộng hòa trong những ngày cuối cùng trước khi Dinh được giải phóng."
      ],
      "actions": {
        "readStoryLabel": "Đọc câu chuyện",
        "continueLabel": "Tiếp tục"
      }
    },
    "checkpointId": "rooftop"
  },
  "bunker": {
    "stationId": "thong-tin-duoi-ham",
    "stationOrder": 5,
    "title": "Thông Tin Dưới Hầm",
    "subtitle": "Trung tâm chỉ huy & liên lạc kiên cố dưới lòng Dinh",
    "xpReward": 150,
    "xpAwardPolicy": "once_per_station",
    "audioEnabled": false,
    "entryFlow": {
      "reuseFromStation": "mat-tien-dinh",
      "keepCameraAndSamplePhotoModal": true,
      "disableOnboardingSpotlightIfAlreadySeen": true,
      "hubLayout": "2x2_puzzle_cover",
      "coverImagePlaceholder": "/images/stations/tang-ham/panorama.webp"
    },
    "minigames": [
      {
        "pieceIndex": 1,
        "id": "th-m1-blueprint-passcode",
        "pieceLabel": "01. Cửa hầm",
        "type": "blueprint_passcode_input",
        "question": "Tìm ba con số trên bản vẽ để mở khóa cửa hầm.",
        "clues": [
          {
            "slot": "A",
            "prompt": "Hầm chia thành mấy khu?"
          },
          {
            "slot": "B",
            "prompt": "Lớp thép bọc tường dày mấy mm?"
          },
          {
            "slot": "C",
            "prompt": "Khu trú ẩn sâu nhất chịu được bom mấy tấn?"
          }
        ],
        "config": {
          "codeLength": 3
        },
        "onWrong": {
          "message": "Mật mã chưa khớp. Đối chiếu cả ba ký hiệu trên bản vẽ nhé.",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Mật mã cửa hầm: 2 – 5 – 2",
          "body": "KS. Phan Văn Điển thiết kế hầm gồm 2 khu chức năng. Lớp thép bọc tường dày 5 mm; khu trú ẩn sâu nhất chịu được bom 2 tấn."
        }
      },
      {
        "pieceIndex": 2,
        "id": "th-m2-rotary-dials",
        "pieceLabel": "02. Đường hầm",
        "type": "ruler_slider",
        "question": "Hệ thống hầm ngầm dài bao nhiêu mét?",
        "config": {
          "min": 0,
          "max": 100,
          "step": 2.5,
          "initialValue": 10,
          "unit": "m",
          "showIncrementButtons": true
        },
        "onWrong": {
          "message": "Kéo hết tới cửa B nhé, đừng dừng giữa đường!",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Đường hầm dài 72,5 m",
          "body": "Tổng chiều dài hệ thống hầm ngầm dưới Dinh Độc Lập là 72,5 m."
        }
      },
      {
        "pieceIndex": 3,
        "id": "th-m3-morse-visual-decode",
        "pieceLabel": "03. Tín hiệu",
        "type": "morse_visual_decode",
        "question": "Đường truyền khẩn cấp bị gián đoạn. Giải mã tín hiệu Morse để biết thiết bị cần tìm.",
        "morseConfig": {
          "audioEnabled": false,
          "visualLedBlink": true,
          "encodedWord": "RADIO",
          "morseCode": ".-.  .-  -..  ..  ---",
          "referenceTable": [
            {
              "char": "A",
              "code": ".-"
            },
            {
              "char": "B",
              "code": "-..."
            },
            {
              "char": "C",
              "code": "-.-."
            },
            {
              "char": "D",
              "code": "-.."
            },
            {
              "char": "E",
              "code": "."
            },
            {
              "char": "F",
              "code": "..-."
            },
            {
              "char": "G",
              "code": "--."
            },
            {
              "char": "H",
              "code": "...."
            },
            {
              "char": "I",
              "code": ".."
            },
            {
              "char": "J",
              "code": ".---"
            },
            {
              "char": "K",
              "code": "-.-"
            },
            {
              "char": "L",
              "code": ".-.."
            },
            {
              "char": "M",
              "code": "--"
            },
            {
              "char": "N",
              "code": "-."
            },
            {
              "char": "O",
              "code": "---"
            },
            {
              "char": "P",
              "code": ".--."
            },
            {
              "char": "Q",
              "code": "--.-"
            },
            {
              "char": "R",
              "code": ".-."
            },
            {
              "char": "S",
              "code": "..."
            },
            {
              "char": "T",
              "code": "-"
            },
            {
              "char": "U",
              "code": "..-"
            },
            {
              "char": "V",
              "code": "...-"
            },
            {
              "char": "W",
              "code": ".--"
            },
            {
              "char": "X",
              "code": "-..-"
            },
            {
              "char": "Y",
              "code": "-.--"
            },
            {
              "char": "Z",
              "code": "--.."
            }
          ]
        },
        "onWrong": {
          "message": "Tín hiệu chưa khớp. Đối chiếu từng nhóm với bảng Morse.",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Tín hiệu: RADIO",
          "body": "Máy vô tuyến điện giữ đường truyền liên lạc khẩn cấp dưới hầm. Hãy tìm nó ở mảnh ghép tiếp theo."
        }
      },
      {
        "pieceIndex": 4,
        "id": "th-m4-photo-capture-radio",
        "pieceLabel": "04. Hiện vật",
        "type": "photo_verify_with_demo",
        "question": "Tín hiệu đã chỉ đường. Hãy tìm và chụp chiếc máy vô tuyến điện quân sự dưới hầm.",
        "config": {
          "targetObjectName": "Máy vô tuyến điện quân sự",
          "keepCameraUploadAndDemoSample": true,
          "demoSampleImage": "/images/stations/tang-ham/m4-may-vo-tuyen-demo.jpg",
          "demoButtonLabel": "Dùng ảnh mẫu (Demo)"
        },
        "onWrong": {
          "message": "Chưa nhận diện được máy vô tuyến điện quân sự rồi. Bạn thử di chuyển lại gần khu vực trưng bày thiết bị liên lạc, lấy rõ toàn bộ cụm máy và chụp lại nhé!",
          "allowRetry": true
        },
        "knowledgeCard": {
          "title": "Máy vô tuyến điện quân sự",
          "body": "Xác thực thành công! Bạn đã tìm đúng chiếc máy vô tuyến điện quân sự – thiết bị từng đảm nhiệm việc truyền nhận thông tin liên lạc khẩn cấp dưới hầm."
        }
      }
    ],
    "completion": {
      "panoramaImage": "/images/stations/tang-ham/panorama.webp",
      "storyTitle": "Câu chuyện Tầng hầm Dinh Độc Lập",
      "storyParagraphs": [
        "Bạn đã khám phá thành công tầng hầm Dinh Độc Lập – nơi từng là trung tâm chỉ huy và liên lạc của chính quyền Việt Nam Cộng hòa. Những căn phòng kiên cố, tấm bản đồ tác chiến và thiết bị truyền tin vẫn lưu giữ dấu tích của những giờ phút căng thẳng trong thời chiến.",
        "Dù hôm nay tầng hầm đã im tiếng, nơi đây vẫn như một nhân chứng thầm lặng, kể lại câu chuyện về những ngày cuối cùng trước bước ngoặt lịch sử 30/4/1975."
      ],
      "actions": {
        "readStoryLabel": "Đọc câu chuyện",
        "continueLabel": "Tiếp tục"
      }
    },
    "checkpointId": "bunker"
  }
} satisfies Record<"rooftop" | "bunker", StationConfig>;
