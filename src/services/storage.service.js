const { ImageKit } = require('@imagekit/nodejs');

const MAX_INLINE_BYTES = 1024 * 1024;

// Upload a patient photo. Without an ImageKit key, small images are kept in the database.
async function uploadFile(buffer, mimetype) {
  if (!process.env.IMAGEKIT_PRIVATE_KEY) {
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(mimetype)) throw new Error('Please choose a PNG, JPG, WEBP or GIF image.');
    if (buffer.length > MAX_INLINE_BYTES) throw new Error('Photo must be 1 MB or smaller.');
    return { url: `data:${mimetype};base64,${buffer.toString('base64')}` };
  }

  const client = new ImageKit({ privateKey: process.env.IMAGEKIT_PRIVATE_KEY });
  return client.files.upload({
    file: buffer.toString('base64'),
    fileName: 'patient_' + Date.now(),
    folder: 'HMS/patient_dps'
  });
}

module.exports = { uploadFile };
