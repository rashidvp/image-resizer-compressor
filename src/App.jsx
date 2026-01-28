import { useState, useRef } from "react";
import "./App.css";

export default function App() {
  const fileInputRef = useRef(null);

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");

  const [targetKB, setTargetKB] = useState("");
  const [originalSize, setOriginalSize] = useState(null);
  const [currentSize, setCurrentSize] = useState(null);

  const [step, setStep] = useState("resize"); // resize | decision | reduce
  const [error, setError] = useState("");

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setOriginalSize((file.size / 1024).toFixed(2));

    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result);
      setPreview("");
      setCurrentSize(null);
      setWidth("");
      setHeight("");
      setTargetKB("");
      setStep("resize");
      setError("");
    };
    reader.readAsDataURL(file);
  };

  /* -------- RESIZE -------- */
  const resizeImage = () => {
    if (!width || !height) {
      setError(
        !width && !height
          ? "Width and Height are required."
          : !width
          ? "Width is required."
          : "Height is required."
      );
      return;
    }

    setError("");

    const img = new Image();
    img.src = image;

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = parseInt(width, 10);
      canvas.height = parseInt(height, 10);

      canvas
        .getContext("2d")
        .drawImage(img, 0, 0, canvas.width, canvas.height);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      const sizeKB = ((dataUrl.length * 3) / 4 / 1024).toFixed(2);

      setPreview(dataUrl);
      setCurrentSize(sizeKB);
      setStep("decision");
    };
  };

  /* -------- REDUCE -------- */
  const reduceSize = () => {
    if (!targetKB) {
      setError("Target size (KB) is required.");
      return;
    }

    setError("");

    const img = new Image();
    img.src = preview;

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d").drawImage(img, 0, 0);

      let minQ = 0.1;
      let maxQ = 1.0;
      let best = "";
      let bestSize = null;

      for (let i = 0; i < 10; i++) {
        const q = (minQ + maxQ) / 2;
        const data = canvas.toDataURL("image/jpeg", q);
        const size =
          (data.length * 3) / 4 / 1024;

        if (size <= targetKB) {
          best = data;
          bestSize = size;
          minQ = q;
        } else {
          maxQ = q;
        }
      }

      if (!best) {
        setError("Target size too small for this image.");
        return;
      }

      setPreview(best);
      setCurrentSize(bestSize.toFixed(2));
    };
  };

  const resetAll = () => {
    setImage(null);
    setPreview("");
    setWidth("");
    setHeight("");
    setTargetKB("");
    setOriginalSize(null);
    setCurrentSize(null);
    setStep("resize");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="page">
      <div className="card">
        <h1>🖼️ Image Tool</h1>
        <p className="subtitle">
          Resize → Check size → Reduce if needed
        </p>

        {/* Upload */}
        <label className="upload-box">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
          />
          {image ? (
            <img
              src={preview || image}
              alt="preview"
              className="upload-preview"
            />
          ) : (
            <span>Click to upload image</span>
          )}
        </label>

        {error && <div className="popup">{error}</div>}

        {/* STEP 1: RESIZE */}
        {step === "resize" && (
          <>
            <div className="inputs two">
              <input
                type="number"
                placeholder="Width"
                value={width}
                onChange={(e) =>
                  /^\d*$/.test(e.target.value) &&
                  setWidth(e.target.value)
                }
              />
              <input
                type="number"
                placeholder="Height"
                value={height}
                onChange={(e) =>
                  /^\d*$/.test(e.target.value) &&
                  setHeight(e.target.value)
                }
              />
            </div>

            <div className="actions">
              <button
                className="btn"
                onClick={resizeImage}
                disabled={!image}
              >
                Resize Image
              </button>
            </div>
          </>
        )}

        {/* STEP 2: DECISION */}
        {step === "decision" && (
          <>
            <div className="size-info">
              <p>Original: {originalSize} KB</p>
              <p>Resized: {currentSize} KB</p>
            </div>

            <div className="actions">
              <a
                href={preview}
                download="resized-image.jpg"
                className="btn success"
              >
                Download
              </a>
              <button
                className="btn"
                onClick={() => setStep("reduce")}
              >
                Reduce Size
              </button>
            </div>
          </>
        )}

        {/* STEP 3: REDUCE */}
        {step === "reduce" && (
          <>
            <div className="inputs">
              <input
                type="number"
                placeholder="Target size (KB)"
                value={targetKB}
                onChange={(e) =>
                  /^\d*$/.test(e.target.value) &&
                  setTargetKB(e.target.value)
                }
              />
            </div>

            <div className="actions">
              <button className="btn" onClick={reduceSize}>
                Apply Reduction
              </button>
            </div>

            <div className="size-info">
              <p>Final size: {currentSize} KB</p>
            </div>

            <div className="actions">
              <a
                href={preview}
                download="final-image.jpg"
                className="btn success"
              >
                Download Final Image
              </a>
            </div>
          </>
        )}

        <button className="reset-btn" onClick={resetAll}>
          Reset
        </button>
      </div>
    </div>
  );
}