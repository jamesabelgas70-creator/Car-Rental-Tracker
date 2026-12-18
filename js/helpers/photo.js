// Photo uploads in the browser (car photos and driver's license photos)

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB: phone camera photos are often 5-12 MB; resizing shrinks them anyway
const MAX_WIDTH = 800;
export const READ_ERROR = 'Could not read this image. Try another file.';

// Reads the chosen file and shrinks it: max 800 px wide (same shape), saved as JPEG at 80% quality.
// Resolves with the data URL (usually under 100 KB) or rejects with a message for the user.
export const resizePhoto = function (file) {
  if (!PHOTO_TYPES.includes(file.type)) {
    return Promise.reject(new Error('Please choose a JPG, PNG or WebP image.'));
  }
  if (file.size > MAX_FILE_SIZE) {
    return Promise.reject(new Error('Photo is too large. Please choose one under 25 MB.'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('error', () => reject(new Error(READ_ERROR)));
    reader.addEventListener('load', () => {
      const img = new Image();
      img.addEventListener('error', () => reject(new Error(READ_ERROR)));
      img.addEventListener('load', () => {
        const scale = Math.min(1, MAX_WIDTH / img.width); // never make small photos bigger
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; // JPEG has no transparency, so see-through PNG parts become white, not black
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      });
      img.src = reader.result;
    });
    reader.readAsDataURL(file);
  });
};
