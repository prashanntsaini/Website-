// Upload se pehle phone me hi video chhota karo. Koi dikkat ho to original file wapas.
export async function compress(file) {
  if (!file?.type?.startsWith("video/") || file.size < 6 * 1048576 || !window.MediaRecorder) return file;
  const type = ["video/mp4;codecs=avc1,mp4a", "video/webm;codecs=vp8,opus"].find(t => MediaRecorder.isTypeSupported(t));
  if (!type) return file;
  const v = document.createElement("video"), url = URL.createObjectURL(file);
  let ac, timer, rec;
  try {
    ac = new AudioContext(); ac.resume();
    v.src = url; v.playsInline = true;
    await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = no; });
    if (!v.videoWidth || !(v.duration <= 180)) return file;
    const k = Math.min(1, 720 / Math.min(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k / 2) * 2; c.height = Math.round(v.videoHeight * k / 2) * 2;
    const g = c.getContext("2d"), out = ac.createMediaStreamDestination();
    ac.createMediaElementSource(v).connect(out);
    await v.play();
    if (ac.state !== "running") return file;          // warna video bina awaaz ke banega
    const parts = [];
    rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 1500000, audioBitsPerSecond: 96000 });
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const stopped = new Promise(ok => rec.onstop = ok);
    rec.start(1000);
    const done = await new Promise(ok => {
      const limit = Date.now() + v.duration * 2000 + 10000;
      v.onended = () => ok(true);
      timer = setInterval(() => { g.drawImage(v, 0, 0, c.width, c.height); if (document.hidden || Date.now() > limit) ok(false); }, 33);
    });
    rec.stop(); await stopped;
    const mime = type.split(";")[0], blob = new Blob(parts, { type: mime });
    return done && blob.size && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + (mime === "video/mp4" ? ".mp4" : ".webm"), { type: mime }) : file;
  } catch { return file; }
  finally { clearInterval(timer); if (rec?.state === "recording") rec.stop(); v.pause(); ac?.close(); URL.revokeObjectURL(url); }
}
