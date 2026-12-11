# Vào Guồng

Ứng dụng tiếng Việt để lập kế hoạch tập luyện, theo dõi cân nặng, vòng bụng và năng lượng hằng ngày. Lần đầu mở ứng dụng, chọn **Dùng dữ liệu của tôi** trong **Hồ sơ & mục tiêu** để bắt đầu nhật ký riêng. Dữ liệu lưu trong trình duyệt đang dùng.

## Chạy cục bộ

Yêu cầu Node.js 20 trở lên.

```sh
npm start
```

Mở [bản chạy cục bộ](http://127.0.0.1:4173). Dùng `npm test` để kiểm tra logic và `npm run build` để tạo thư mục `dist/`.

## GitHub Pages

Workflow `.github/workflows/pages.yml` kiểm thử và triển khai thư mục `dist/` mỗi khi nhánh `main` được cập nhật. Trong **Settings → Pages → Build and deployment**, chọn **GitHub Actions**. Có thể chạy lại workflow **Deploy GitHub Pages** từ tab **Actions** sau khi bật Pages.

## Cách tính

- BMI theo [phân loại người trưởng thành của CDC](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html). BMR dùng công thức [Mifflin–St Jeor](https://pubmed.ncbi.nlm.nih.gov/2305711/). TDEE dùng BMR nhân hệ số vận động.
- Mục tiêu nạp dùng mức duy trì hoặc mức thâm hụt vừa phải tùy hồ sơ và cân nặng mục tiêu. Năng lượng từ nhật ký vận động hiển thị riêng. Các giá trị là ước tính.
- Đồng hồ ước tính calo theo từng hiệp và cộng dồn theo động tác. Tổng cả buổi gồm thời gian khởi động và nghỉ đã ghi. Ước tính dùng mức MET của mỗi giai đoạn, cân nặng và thời gian đồng hồ chạy. [Cách quy đổi MET](https://pacompendium.com/)
- Giáo án dùng số hiệp và số lần lặp cho bài sức mạnh, kèm thời gian tập và nghỉ theo hồ sơ. **Tăng tải** bổ sung một hiệp mỗi bài khi thể trạng và nhật ký cho phép. Giáo án giảm cân và duy trì có thể thêm tim mạch cuối buổi. Thứ Ba dành cho bóng đá, các buổi tập vào thứ Hai hoặc thứ Tư được giảm tải.
- Các nguyên tắc chọn bài và tăng tải tham khảo [hướng dẫn tập sức mạnh ACSM 2026](https://doi.org/10.1249/MSS.0000000000003897), [hướng dẫn số lần lặp của NHS](https://www.nhs.uk/live-well/exercise/how-to-improve-strength-flexibility/) và [khuyến nghị vận động cho người lớn của CDC](https://www.cdc.gov/physical-activity-basics/guidelines/adults.html). Clip và hình động tác là mô phỏng kèm chỉ dẫn tiếng Việt.
- Giáo án giảm cân có **Sức mạnh + tim mạch** và **Ưu tiên đi bộ**. Mức đi bộ thay đổi theo trình độ và phản hồi, kèm khởi động, thả lỏng và các bài sức mạnh. Tham khảo [kế hoạch đi bộ mẫu của NHLBI](https://www.nhlbi.nih.gov/health/healthdisp/pdf/tipsheets/Sample-Walking-Program.pdf) và [hướng dẫn vận động của NIDDK](https://www.niddk.nih.gov/health-information/weight-management/staying-active-at-any-size).
- Giáo án **Tại nhà** luân phiên hai buổi toàn thân. Mức khởi đầu dùng ghế và chống đẩy tường. Khi tăng trình độ, giáo án chuyển sang squat, chống đẩy tay cao và chùng chân bước lùi tùy buổi. [MuscleWiki · Full Body At Home Novice Routine](https://musclewiki.com/routine/full-body-at-home-novice-routine) · [Muscle & Strength · Full Body Bodyweight Workout](https://www.muscleandstrength.com/workouts/full-body-bodyweight-workout.html)
- Bài đứng lên từ ghế tham khảo [cách điều chỉnh bài tập của ACE](https://www.acefitness.org/resources/pros/expert-articles/5296/exercises-for-clients-with-obesity-training-progressions-to-try/). Bài nhón gót tham khảo [hướng dẫn nhón gót trên sàn của Muscle & Strength](https://www.muscleandstrength.com/exercises/floor-calf-raise.html).
