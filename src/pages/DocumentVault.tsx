import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileText,
  Trash2,
  Eye,
  MessageSquareText,
  AlertCircle,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';
import { useToast } from '../components/Toast.tsx';

interface VaultDocument {
  id: string;
  originalName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  sha256: string;
  category: string;
  extractionStatus: 'indexed' | 'metadata_only';
  extractionNote: string;
  extractedPreview: string;
  chunkCount: number;
  createdAt: string;
}

const CATEGORIES = [
  { value: 'soil_report', label: 'Soil Health Report' },
  { value: 'crop_photo', label: 'Crop / Leaf Photo' },
  { value: 'fertilizer_label', label: 'Fertilizer / Input Label' },
  { value: 'subsidy_doc', label: 'Scheme / Subsidy Notice' },
  { value: 'other', label: 'Other Farm Document' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentVault() {
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState('soil_report');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    try {
      const res = await api.get('/documents');
      setDocs(res.data.documents || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your documents.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Select a PDF, PNG, or JPEG file first.');
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('category', category);

      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      notifySuccess('Document validated, stored, and indexed into your private collection.');
      loadDocs();
    } catch (err) {
      const msg = extractApiError(err, 'Upload failed.');
      setError(msg);
      notifyError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleView = async (doc: VaultDocument) => {
    try {
      const res = await api.get(`/documents/${doc.id}/file`, { responseType: 'blob' });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(res.data);
      setPreviewUrl(url);
      setPreviewDoc(doc);
    } catch (err) {
      notifyError(extractApiError(err, 'Could not open this document.'));
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewDoc(null);
  };

  const handleDelete = async (doc: VaultDocument) => {
    try {
      await api.delete(`/documents/${doc.id}`);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      notifySuccess('Document and its private RAG vector chunks deleted.');
    } catch (err) {
      notifyError(extractApiError(err, 'Could not delete document.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <section className="bg-white border border-[#e2e8e3] rounded-xl p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-[#122017]">
            Upload Private Farm Document
          </h2>
          <p className="mt-1 text-xs text-[#526358]">
            Accepted formats: PDF, PNG, JPEG (max 10 MB). Files are verified by magic-byte signature, hashed with SHA-256, and isolated strictly to your account.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label htmlFor="vault-file" className="block text-xs font-medium text-[#122017] mb-1.5">
              Select file (PDF, PNG, JPEG)
            </label>
            <input
              ref={fileInputRef}
              id="vault-file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-[#526358] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-[#d4ddd6] file:text-xs file:font-medium file:bg-[#f8faf8] file:text-[#122017] hover:file:bg-[#effaf3]"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="vault-cat" className="block text-xs font-medium text-[#122017] mb-1.5">
              Document category
            </label>
            <select
              id="vault-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Indexing…' : 'Upload & Index'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Documents List */}
      <section className="bg-white border border-[#e2e8e3] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8e3] flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[#122017]">
            Your Uploaded Documents
          </h3>
          <span className="text-xs text-[#526358] tabular-nums">{docs.length} stored</span>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[#526358]">Loading documents…</div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="w-8 h-8 text-[#9aa89e] mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm font-medium text-[#122017]">No private documents uploaded yet</p>
            <p className="text-xs text-[#526358] mt-1 max-w-md mx-auto">
              Upload a Soil Health Card PDF or crop leaf photograph above. Only you can view, query, or delete your files.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#eef2ef]">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#fcfdfc]"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {doc.mimeType === 'application/pdf' ? (
                      <FileText className="w-4 h-4 text-[#156f3c] shrink-0" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#156f3c] shrink-0" />
                    )}
                    <h4 className="text-sm font-semibold text-[#122017] truncate">
                      {doc.originalName}
                    </h4>
                  </div>

                  <div className="text-xs text-[#526358] flex flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
                    <span>{CATEGORIES.find((c) => c.value === doc.category)?.label || doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(doc.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {doc.extractionStatus === 'indexed'
                        ? `Indexed (${doc.chunkCount} chunks)`
                        : 'Metadata saved'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>SHA-256: {doc.sha256.slice(0, 12)}…</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(doc.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>

                  {doc.extractionNote && (
                    <p className="text-xs text-[#526358] leading-relaxed">{doc.extractionNote}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/chatbot?doc=${doc.id}`)}
                    className="px-3 py-2 text-xs font-medium text-[#115831] bg-[#effaf3] rounded-lg hover:bg-[#d8f2e1] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>Ask AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleView(doc)}
                    className="px-3 py-2 text-xs font-medium text-[#122017] border border-[#e2e8e3] rounded-lg hover:bg-[#f4f7f4] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc)}
                    className="px-3 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Preview Modal */}
      {previewDoc && previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewDoc.originalName}`}
        >
          <div className="bg-white rounded-xl border border-[#e2e8e3] w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e2e8e3] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#122017] truncate">
                  {previewDoc.originalName}
                </div>
                <div className="text-xs text-[#526358] font-mono">
                  SHA-256: {previewDoc.sha256}
                </div>
              </div>
              <button
                type="button"
                onClick={closePreview}
                className="p-1.5 text-[#526358] hover:text-[#122017] rounded-lg hover:bg-[#f4f7f4]"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-[#f8faf8] p-4 flex items-center justify-center min-h-[400px]">
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewUrl}
                  title={previewDoc.originalName}
                  className="w-full h-[65vh] rounded-lg border border-[#e2e8e3] bg-white"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={previewDoc.originalName}
                  className="max-w-full max-h-[70vh] rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
