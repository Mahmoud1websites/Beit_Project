/* global importScripts, MP4Box, DataStream, VideoDecoder, EncodedVideoChunk */
importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');

const MAX_IN_FLIGHT = 16;
const MAX_DECODE_QUEUE = 6;

let encoderPorts = [];
let nextPort = 0;
let encodeW = 1600;
let encodeH = 900;
let globalInFlight = 0;

const activeJobs = new Set();

function getDataStreamCtor() {
  if (typeof DataStream !== 'undefined') return DataStream;
  if (typeof MP4Box !== 'undefined' && MP4Box.DataStream) return MP4Box.DataStream;
  return null;
}

function getDescription(trak) {
  const entry = trak && trak.mdia && trak.mdia.minf && trak.mdia.minf.stbl && trak.mdia.minf.stbl.stsd
    ? trak.mdia.minf.stbl.stsd.entries[0]
    : null;
  if (!entry) return undefined;
  const box = entry.avcC || entry.hvcC || entry.vpcC;
  if (!box) return undefined;
  const DS = getDataStreamCtor();
  if (!DS) return undefined;
  const stream = new DS(undefined, 0, DS.BIG_ENDIAN);
  box.write(stream);
  return new Uint8Array(stream.buffer, 8);
}

function pumpAll() {
  for (const job of activeJobs) {
    job.pump();
  }
}

function encodeBitmap(clipIndex, frameIndex, bitmap, onEncoded) {
  const port = encoderPorts[nextPort];
  nextPort = (nextPort + 1) % encoderPorts.length;
  const key = `${clipIndex}:${frameIndex}`;
  pendingCallbacks.set(key, onEncoded);
  port.postMessage(
    { clipIndex, frameIndex, bitmap, width: encodeW, height: encodeH },
    [bitmap]
  );
}

const pendingCallbacks = new Map();

function attachEncoderPort(port) {
  port.onmessage = (event) => {
    const { clipIndex, frameIndex, blob } = event.data;
    const key = `${clipIndex}:${frameIndex}`;
    const cb = pendingCallbacks.get(key);
    pendingCallbacks.delete(key);
    if (globalInFlight > 0) globalInFlight--;
    if (cb) cb(blob);
    pumpAll();
  };
}

async function decodeClip(clipIndex, url) {
  if (typeof VideoDecoder === 'undefined') {
    self.postMessage({ type: 'error', clipIndex });
    return;
  }

  let res;
  try {
    res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('fetch failed');
  } catch {
    self.postMessage({ type: 'error', clipIndex });
    return;
  }

  const buffer = await res.arrayBuffer();
  buffer.fileStart = 0;

  await new Promise((resolve) => {
    const mp4 = MP4Box.createFile();
    let decoder = null;
    let samples = [];
    let feedIdx = 0;
    let outIdx = 0;
    let clipInFlight = 0;
    let flushing = false;
    let finished = false;
    let samplesReady = false;

    const finish = (failed) => {
      if (finished) return;
      finished = true;
      activeJobs.delete(job);
      if (decoder && decoder.state !== 'closed') {
        try {
          decoder.close();
        } catch {
          // ignore close error
        }
      }
      self.postMessage({ type: failed ? 'error' : 'done', clipIndex });
      resolve();
    };

    const maybeFinish = () => {
      if (samplesReady && feedIdx >= samples.length && flushing && clipInFlight === 0) {
        finish(false);
      }
    };

    const job = {
      pump() {
        if (finished || !decoder || !samplesReady || decoder.state !== 'configured') return;
        while (
          feedIdx < samples.length &&
          globalInFlight < MAX_IN_FLIGHT &&
          decoder.decodeQueueSize < MAX_DECODE_QUEUE
        ) {
          const s = samples[feedIdx++];
          globalInFlight++;
          clipInFlight++;
          const chunk = new EncodedVideoChunk({
            type: s.is_sync ? 'key' : 'delta',
            timestamp: Math.round((s.cts * 1e6) / s.timescale),
            duration: Math.round((s.duration * 1e6) / s.timescale),
            data: s.data,
          });
          decoder.decode(chunk);
        }

        if (feedIdx >= samples.length && !flushing) {
          flushing = true;
          decoder
            .flush()
            .then(() => {
              maybeFinish();
            })
            .catch(() => finish(true));
        }
      },
    };

    activeJobs.add(job);

    mp4.onError = () => finish(true);

    mp4.onReady = (info) => {
      const track = info.videoTracks && info.videoTracks[0];
      if (!track) {
        finish(true);
        return;
      }

      const trak = mp4.getTrackById(track.id);
      const description = getDescription(trak);

      decoder = new VideoDecoder({
        output: (frame) => {
          const frameIndex = outIdx++;
          createImageBitmap(frame)
            .then((bitmap) => {
              frame.close();
              encodeBitmap(clipIndex, frameIndex, bitmap, (blob) => {
                clipInFlight--;
                if (blob) {
                  self.postMessage({ type: 'frame', clipIndex, frameIndex, blob });
                }
                maybeFinish();
              });
            })
            .catch(() => {
              frame.close();
              if (globalInFlight > 0) globalInFlight--;
              clipInFlight--;
              maybeFinish();
            });
        },
        error: () => finish(true),
      });

      decoder.configure({
        codec: track.codec,
        codedWidth: track.video.width,
        codedHeight: track.video.height,
        description,
      });

      mp4.setExtractionOptions(track.id, null, { nbSamples: 100000 });
      mp4.start();
    };

    mp4.onSamples = (_id, _user, extracted) => {
      if (extracted && extracted.length) {
        for (let i = 0; i < extracted.length; i++) {
          samples.push(extracted[i]);
        }
      }
      samplesReady = true;
      self.postMessage({ type: 'meta', clipIndex, totalFrames: samples.length });
      job.pump();
    };

    try {
      mp4.appendBuffer(buffer);
      mp4.flush();
    } catch {
      finish(true);
    }
  });
}

self.onmessage = async (event) => {
  const data = event.data;
  if (!data || data.type !== 'init') return;

  encoderPorts = data.ports;
  encodeW = data.encodeWidth;
  encodeH = data.encodeHeight;
  for (const port of encoderPorts) {
    attachEncoderPort(port);
  }

  const urls = data.urls || [];
  const batches = [
    [0, 1],
    [2, 3],
    [4],
  ];

  for (const batch of batches) {
    await Promise.all(
      batch
        .filter((idx) => idx < urls.length)
        .map((idx) => decodeClip(idx, urls[idx]))
    );
  }
};
