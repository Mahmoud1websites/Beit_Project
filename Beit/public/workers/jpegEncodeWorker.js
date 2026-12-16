let canvas = null;
let ctx = null;
let curW = 0;
let curH = 0;

function ensureCanvas(w, h) {
  if (!canvas || curW !== w || curH !== h) {
    canvas = new OffscreenCanvas(w, h);
    ctx = canvas.getContext('2d', { alpha: false });
    curW = w;
    curH = h;
  }
}

function handlePortMessage(port, event) {
  const { clipIndex, frameIndex, bitmap, width, height } = event.data;
  (async () => {
    try {
      ensureCanvas(width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
      port.postMessage({ clipIndex, frameIndex, blob });
    } catch {
      if (bitmap && typeof bitmap.close === 'function') {
        bitmap.close();
      }
      port.postMessage({ clipIndex, frameIndex, blob: null });
    }
  })();
}

self.onmessage = (event) => {
  if (event.data && event.data.type === 'port') {
    const port = event.data.port;
    port.onmessage = (e) => handlePortMessage(port, e);
  }
};
