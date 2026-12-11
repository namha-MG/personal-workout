const muscleWiki = (slug, label) => ({ label: 'MuscleWiki · ' + label, url: 'https://musclewiki.com/exercise/' + slug });

export const homeWorkoutReferences = [
  { label: 'MuscleWiki · Giáo án toàn thân tại nhà', url: 'https://musclewiki.com/routine/full-body-at-home-novice-routine' },
  { label: 'Muscle & Strength · Giáo án toàn thân dùng trọng lượng cơ thể', url: 'https://www.muscleandstrength.com/workouts/full-body-bodyweight-workout.html' }
];

const muscleStrengthVideo = (path, id, variant = '') => ({
  source: { label: 'Muscle & Strength', url: 'https://www.muscleandstrength.com/exercises/' + path },
  embed: 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&rel=0',
  variant
});

export const homeExerciseVideos = {
  incline: muscleStrengthVideo('incline-push-ups.html', 'I-UcpGYK5cM'),
  lunge: muscleStrengthVideo('rear-bodyweight-lunge.html', 'hufyk-2xQ5g'),
  calf: {
    source: { label: 'Muscle & Strength', url: 'https://www.muscleandstrength.com/exercises/floor-calf-raise.html' },
    embed: 'https://player.vimeo.com/video/756793493?playsinline=1',
    variant: 'Bạn có thể vịn tường để giữ thăng bằng.'
  },
  squat: muscleStrengthVideo('bodyweight-squat.html', '0PboqagHAjs', 'Video minh họa biến thể đặt tay sau đầu.'),
  pushup: muscleStrengthVideo('wall-push-up', '-VmCZ7BuAbQ'),
  bridge: muscleStrengthVideo('bodyweight-glute-bridge', 'mm4wbmtDrUc'),
  deadbug: muscleStrengthVideo('dead-bug', 'eEhoSeBFoBk'),
  bird: muscleStrengthVideo('contralateral-bird-dog', 'DFdLL82SEiw')
};

export const weightLossReferences = {
  walking: { label: 'NHLBI · Kế hoạch đi bộ mẫu', url: 'https://www.nhlbi.nih.gov/health/healthdisp/pdf/tipsheets/Sample-Walking-Program.pdf' },
  activity: { label: 'NIDDK · Vận động phù hợp thể trạng', url: 'https://www.niddk.nih.gov/health-information/weight-management/staying-active-at-any-size' },
  chair: { label: 'ACE · Bài sức mạnh có điểm tựa', url: 'https://www.acefitness.org/resources/pros/expert-articles/5296/exercises-for-clients-with-obesity-training-progressions-to-try/' },
  calf: { label: 'Muscle & Strength · Nhón gót trên sàn', url: 'https://www.muscleandstrength.com/exercises/floor-calf-raise.html' }
};

export const exercises = {
  incline: { name: 'Chống đẩy tay cao', group: 'Ngực & tay sau', gear: 'Mặt bàn cố định, chắc chắn', source: muscleWiki('incline-push-up', 'Chống đẩy tay cao'), tips: ['Đặt hai tay lên mặt bàn chắc, rộng hơn vai một chút.', 'Bước lùi để thân tạo đường thẳng. Gập khuỷu và hạ ngực có kiểm soát.', 'Đẩy người trở lại. Dùng tường để tập ở mức nhẹ hơn.'] },
  lunge: { name: 'Chùng chân bước lùi', group: 'Đùi & mông', gear: 'Khoảng trống, tường để vịn nếu cần', source: { label: 'Muscle & Strength · Chùng chân bước lùi', url: 'https://www.muscleandstrength.com/exercises/rear-bodyweight-lunge.html' }, tips: ['Bước một chân ra sau và giữ thân thẳng.', 'Gập hai gối trong biên độ thoải mái, giữ bàn chân trước chạm sàn.', 'Dồn lực qua chân trước để đứng lên, rồi đổi bên.'] },
  chair: { name: 'Đứng lên từ ghế', group: 'Đùi & mông', gear: 'Ghế chắc, không bánh xe', source: weightLossReferences.chair, tips: ['Đặt ghế tựa tường, ngồi với hai bàn chân chạm sàn.', 'Nghiêng thân nhẹ về trước, dồn lực qua hai chân để đứng lên.', 'Đẩy hông ra sau và ngồi xuống chậm. Dùng tay hỗ trợ nếu cần.'] },
  calf: { name: 'Nhón gót có điểm tựa', group: 'Bắp chân & thăng bằng', gear: 'Tường hoặc mặt bàn chắc', source: weightLossReferences.calf, tips: ['Đứng thẳng, chân rộng bằng hông, đặt tay nhẹ lên điểm tựa.', 'Nâng cả hai gót chậm, giữ trọng lượng đều trên hai chân.', 'Hạ gót về sàn có kiểm soát.'] },
  walk: { name: 'Đi bộ nhịp vừa', group: 'Tim mạch', gear: 'Lối đi bằng phẳng hoặc máy chạy bộ', source: weightLossReferences.activity, tips: ['Bắt đầu với bước ngắn, thả lỏng vai và vung tay tự nhiên.', 'Tăng nhịp dần tới mức vẫn nói được trọn câu.', 'Giảm tốc ở cuối buổi. Có thể đi bộ tại chỗ nếu thiếu không gian.'] },
  squat: { name: 'Squat không tạ', group: 'Đùi & mông', gear: 'Không dụng cụ', source: muscleWiki('bodyweight-squat', 'Squat không tạ'), tips: ['Đứng chân rộng bằng vai, mũi chân hơi mở.', 'Đẩy hông ra sau và gập gối trong biên độ thoải mái.', 'Giữ gót chạm sàn, đứng lên có kiểm soát.'] },
  pushup: { name: 'Chống đẩy tường', group: 'Ngực & tay sau', gear: 'Tường chắc', source: { label: 'Muscle & Strength · Chống đẩy tường', url: 'https://cdn.muscleandstrength.com/exercises/wall-push-up' }, tips: ['Đặt tay ngang ngực trên tường, chân lùi một bước.', 'Giữ thân thẳng, từ từ gập khuỷu để đưa ngực gần tường.', 'Đẩy người về vị trí đầu, giữ vai thư giãn.'] },
  bridge: { name: 'Nâng hông', group: 'Mông & đùi sau', gear: 'Thảm tập', source: muscleWiki('glute-bridge', 'Nâng hông'), tips: ['Nằm ngửa, gập gối và đặt bàn chân trên sàn.', 'Siết cơ mông rồi nâng hông lên, giữ xương sườn hạ.', 'Hạ từ từ và tránh ưỡn lưng.'] },
  deadbug: { name: 'Dead bug', group: 'Thân giữa', gear: 'Thảm tập', source: muscleWiki('dead-bug', 'Dead bug'), tips: ['Nằm ngửa, hướng tay lên, nâng đùi và gập gối.', 'Duỗi tay và chân đối diện trong khi giữ lưng dưới ổn định.', 'Về vị trí đầu rồi đổi bên.'] },
  march: { name: 'Đi bộ tại chỗ', group: 'Tim mạch nhẹ', gear: 'Không dụng cụ', source: weightLossReferences.activity, tips: ['Đứng thẳng, nhìn về phía trước.', 'Nâng từng chân luân phiên và vung tay tự nhiên.', 'Giữ nhịp vừa phải, vẫn có thể nói trọn câu.'] },
  bird: { name: 'Bird dog', group: 'Thân giữa & thăng bằng', gear: 'Thảm tập', source: muscleWiki('bird-dog', 'Bird dog'), tips: ['Chống tay dưới vai và gối dưới hông.', 'Duỗi tay và chân đối diện, giữ hông hướng xuống sàn.', 'Thu tay chân về rồi đổi bên, tránh xoay người.'] },
  goblet: { name: 'Goblet squat', group: 'Đùi & mông', gear: 'Một tạ đơn', tips: ['Giữ một tạ nhẹ sát ngực, đứng chân rộng bằng vai.', 'Gập hông và gối, giữ gót chân trên sàn.', 'Đứng lên có kiểm soát, giữ tạ sát người.'] },
  row: { name: 'Kéo tạ một tay', group: 'Lưng & tay trước', gear: 'Ghế chắc, một tạ đơn', tips: ['Chống một tay trên ghế, giữ cột sống trung tính.', 'Kéo khuỷu tay cầm tạ về sát hông.', 'Hạ tạ từ từ rồi đổi bên ở giữa hiệp.'] },
  press: { name: 'Đẩy tạ nằm sàn', group: 'Ngực & tay sau', gear: 'Hai tạ đơn nhẹ', tips: ['Nằm ngửa, gập gối, giữ tạ phía trên vai.', 'Hạ tạ đến khi cánh tay trên chạm nhẹ sàn.', 'Đẩy tạ lên có kiểm soát, giữ cổ tay thẳng.'] }
};
