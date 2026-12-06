/** Files picked in the browser -> [{ name, data }] where data is a "data:<type>;base64,..." string (for a JSON upload).
 *  HEIC photos often come with an empty type: they get "image/heic" from their name. */
export default function readFiles(files) {
  return Promise.all([...files].map((file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      let data = String(reader.result);
      if (/\.hei[cf]$/i.test(file.name)) data = data.replace(/^data:[^;]*;/, "data:image/heic;");
      resolve({ name: file.name, data });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  })));
}
