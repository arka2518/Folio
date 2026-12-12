import React, { useRef, useState } from 'react';
import { Check, ReceiptText } from 'lucide-react';

export default function ScanBill({ status, progress, onFile }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const scanning = status === 'scanning';
  const complete = status === 'review';

  return (
    <div
      className={`upload scan-upload ${dragging && !scanning ? 'drag' : ''}`}
      data-status={status}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = scanning ? 'none' : 'copy';
        if (!scanning) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (!scanning) onFile(event.dataTransfer.files[0]);
      }}
    >
      <div className="scanner-frame" aria-hidden="true">
        <span className="scan-corner"/><span className="scan-corner"/>
        <span className="scan-corner"/><span className="scan-corner"/>
        {complete
          ? <span className="scan-success"><Check size={34}/></span>
          : <ReceiptText className="scan-document" size={64}/>}
        {scanning && <span className="scan-beam"/>}
      </div>
      <div className="scan-status" role="status">
        <h3>{scanning ? 'Scanning your bill' : complete ? 'Ready for review' : status === 'manual' ? 'Review your document' : 'Drop your invoice here'}</h3>
        <p>{scanning ? 'Extracting details from your document' : complete ? 'Check the extracted details before saving' : status === 'manual' ? 'Enter the details using your source document' : 'Or choose a file from your device'}</p>
      </div>
      {scanning && <progress className="scan-progress" aria-label="Document extraction progress" value={progress ?? undefined} max={100}/>}
      <input
        ref={input}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files[0];
          event.currentTarget.value = '';
          onFile(file);
        }}
      />
      <button className="button primary" type="button" disabled={scanning} onClick={() => input.current?.click()}>
        {status === 'idle' || scanning ? 'Choose file' : 'Scan another bill'}
      </button>
    </div>
  );
}
