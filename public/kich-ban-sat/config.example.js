// Mẫu cấu hình Firebase cho Kịch Bản Sát.
// Khi muốn tách riêng hoàn toàn Realtime Database sang project Firebase của riêng bạn,
// tạo Web App trong Firebase Console (bật Anonymous Auth + Realtime Database)
// rồi thay các giá trị dưới đây vào file public/kich-ban-sat/config.js.
window.FIREBASE_CONFIG = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'your-project.firebaseapp.com',
  databaseURL: 'https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'your-project',
  storageBucket: 'your-project.firebasestorage.app',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:0000000000000000000000',
};
window.FIREBASE_EMULATOR = false;
