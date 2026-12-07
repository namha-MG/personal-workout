export const weightLossReferences = {
  walking: { label: 'NHLBI · Kế hoạch đi bộ mẫu', url: 'https://www.nhlbi.nih.gov/health/healthdisp/pdf/tipsheets/Sample-Walking-Program.pdf' },
  activity: { label: 'NIDDK · Vận động phù hợp thể trạng', url: 'https://www.niddk.nih.gov/health-information/weight-management/staying-active-at-any-size' },
  chair: { label: 'ACE · Bài sức mạnh có điểm tựa', url: 'https://www.acefitness.org/resources/pros/expert-articles/5296/exercises-for-clients-with-obesity-training-progressions-to-try/' },
  calf: { label: 'NHS · Video đứng lên và nhón gót', url: 'https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/' }
};

export const exercises = {
  chair: { name: 'Đứng lên từ ghế', group: 'Đùi & mông', gear: 'Ghế chắc, không bánh xe', source: weightLossReferences.chair, tips: ['Đặt ghế tựa tường, ngồi với hai bàn chân chạm sàn.', 'Nghiêng thân nhẹ về trước, dồn lực qua hai chân để đứng lên.', 'Đẩy hông ra sau và ngồi xuống chậm. Dùng tay hỗ trợ nếu cần.'] },
  calf: { name: 'Nhón gót có điểm tựa', group: 'Bắp chân & thăng bằng', gear: 'Tường hoặc mặt bàn chắc', source: weightLossReferences.calf, tips: ['Đứng thẳng, chân rộng bằng hông, đặt tay nhẹ lên điểm tựa.', 'Nâng cả hai gót chậm, giữ trọng lượng đều trên hai chân.', 'Hạ gót về sàn có kiểm soát.'] },
  walk: { name: 'Đi bộ nhịp vừa', group: 'Tim mạch', gear: 'Lối đi bằng phẳng hoặc máy chạy bộ', source: weightLossReferences.activity, tips: ['Bắt đầu với bước ngắn, thả lỏng vai và vung tay tự nhiên.', 'Tăng nhịp dần tới mức vẫn nói được trọn câu.', 'Giảm tốc ở cuối buổi. Có thể đi bộ tại chỗ nếu thiếu không gian.'] },
  squat: { name: 'Squat không tạ', group: 'Đùi & mông', gear: 'Không dụng cụ', tips: ['Đứng chân rộng bằng vai, mũi chân hơi mở.', 'Đẩy hông ra sau và gập gối trong biên độ thoải mái.', 'Giữ gót chạm sàn, đứng lên có kiểm soát.'] },
  pushup: { name: 'Chống đẩy tường', group: 'Ngực & tay sau', gear: 'Tường chắc', tips: ['Đặt tay ngang ngực trên tường, chân lùi một bước.', 'Giữ thân thẳng, từ từ gập khuỷu để đưa ngực gần tường.', 'Đẩy người về vị trí đầu, giữ vai thư giãn.'] },
  bridge: { name: 'Nâng hông', group: 'Mông & đùi sau', gear: 'Thảm tập', tips: ['Nằm ngửa, gập gối và đặt bàn chân trên sàn.', 'Siết cơ mông rồi nâng hông lên, giữ xương sườn hạ.', 'Hạ từ từ và tránh ưỡn lưng.'] },
  deadbug: { name: 'Dead bug', group: 'Thân giữa', gear: 'Thảm tập', tips: ['Nằm ngửa, hướng tay lên, nâng đùi và gập gối.', 'Duỗi tay và chân đối diện trong khi giữ lưng dưới ổn định.', 'Về vị trí đầu rồi đổi bên.'] },
  march: { name: 'Đi bộ tại chỗ', group: 'Tim mạch nhẹ', gear: 'Không dụng cụ', tips: ['Đứng thẳng, nhìn về phía trước.', 'Nâng từng chân luân phiên và vung tay tự nhiên.', 'Giữ nhịp vừa phải, vẫn có thể nói trọn câu.'] },
  bird: { name: 'Bird dog', group: 'Thân giữa & thăng bằng', gear: 'Thảm tập', tips: ['Chống tay dưới vai và gối dưới hông.', 'Duỗi tay và chân đối diện, giữ hông hướng xuống sàn.', 'Thu tay chân về rồi đổi bên, tránh xoay người.'] },
  goblet: { name: 'Goblet squat', group: 'Đùi & mông', gear: 'Một tạ đơn', tips: ['Giữ một tạ nhẹ sát ngực, đứng chân rộng bằng vai.', 'Gập hông và gối, giữ gót chân trên sàn.', 'Đứng lên có kiểm soát, giữ tạ sát người.'] },
  row: { name: 'Kéo tạ một tay', group: 'Lưng & tay trước', gear: 'Ghế chắc, một tạ đơn', tips: ['Chống một tay trên ghế, giữ cột sống trung tính.', 'Kéo khuỷu tay cầm tạ về sát hông.', 'Hạ tạ từ từ rồi đổi bên ở giữa hiệp.'] },
  press: { name: 'Đẩy tạ nằm sàn', group: 'Ngực & tay sau', gear: 'Hai tạ đơn nhẹ', tips: ['Nằm ngửa, gập gối, giữ tạ phía trên vai.', 'Hạ tạ đến khi cánh tay trên chạm nhẹ sàn.', 'Đẩy tạ lên có kiểm soát, giữ cổ tay thẳng.'] }
};
