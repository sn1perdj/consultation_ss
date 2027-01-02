'use client';

import { useEffect, useRef, useState } from 'react';
import { compressIdentityFile } from '@/lib/identity-compression';
import { ExternalLink, FileCheck2, LoaderCircle, Trash2, Upload } from 'lucide-react';

export default function IdentityUpload({ id, label, file, error, onChange, onBusy }: { id: string; label: string; file?: File; error?: string; onChange: (file?: File) => void; onBusy: (busy: boolean) => void }) {
  const [processing, setProcessing] = useState(false), [localError, setLocalError] = useState(''), [preview, setPreview] = useState('');
  const active = useRef(true);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => setPreview(url), 0);
    return () => { clearTimeout(timer); URL.revokeObjectURL(url); };
  }, [file]);
  async function select(file?: File) {
    if (!file) { onChange(undefined); return; }
    setProcessing(true); setLocalError(''); onBusy(true); onChange(undefined);
    try { const result = await compressIdentityFile(file); if (active.current) onChange(result); }
    catch (error) { if (active.current) setLocalError(error instanceof Error ? error.message : 'Unable to process this file. Please try a clear image.'); }
    finally { if (active.current) { setProcessing(false); onBusy(false); } }
  }
  function removeFile() {
    setLocalError('');
    setPreview('');
    if (inputRef.current) inputRef.current.value = '';
    onChange(undefined);
  }
  return <div className={`reg-field reg-id-upload${error || localError ? ' has-error' : ''}`}>
    <label htmlFor={id}>{label} <span aria-hidden="true">*</span></label>
    <input ref={inputRef} id={id} className="reg-sr-only" type="file" accept=".jpg,.jpeg,.png,.pdf" aria-invalid={Boolean(error || localError)} aria-describedby={`${id}-hint${error || localError ? ` ${id}-error` : ''}`} onChange={e => void select(e.target.files?.[0])} />
    <button type="button" className={`reg-upload-trigger${file ? ' has-file' : ''}`} disabled={processing} onClick={() => inputRef.current?.click()} aria-controls={id}>
      <Upload size={16} aria-hidden="true" />
      <span>{processing ? 'Preparing file…' : file ? 'Replace photo ID' : 'Upload photo ID'}</span>
    </button>
    <small id={`${id}-hint`}>JPG, JPEG, PNG or PDF. Large files are compressed on your device to below 1 MB.</small>
    {processing && <span className="reg-upload-processing" role="status"><LoaderCircle size={15} />Preparing a readable copy…</span>}
    {file && !processing && <div className="reg-upload-ready"><FileCheck2 size={16} /><span>{file.name} · {Math.ceil(file.size / 1024)} KB</span><div className="reg-upload-actions">{preview && <a href={preview} target="_blank" rel="noopener noreferrer">Preview ID <ExternalLink size={13} /></a>}<button type="button" className="reg-upload-remove" onClick={removeFile} aria-label={`Remove ${label}`}><Trash2 size={13} />Remove</button></div></div>}
    {(localError || error) && <small className="reg-field-error" id={`${id}-error`} role="alert">{localError || error}</small>}
  </div>;
}
