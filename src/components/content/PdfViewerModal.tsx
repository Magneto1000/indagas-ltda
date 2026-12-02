'use client';

import React from 'react';

interface PdfViewerModalProps {
  pdfUrl: string;
  title: string;
  onClose: () => void;
}

export default function PdfViewerModal({ pdfUrl, title, onClose }: PdfViewerModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-white border-2 border-black rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b-2 border-black bg-blue-50">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-blue-200 border-2 border-black rounded-lg text-xs font-extrabold uppercase text-blue-900">
              Visualizador PDF
            </span>
            <h3 className="font-extrabold text-black text-base truncate max-w-xl">{title}</h3>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-black text-white text-xs font-extrabold uppercase rounded-xl border-2 border-black hover:translate-y-1 transition"
            >
              Baixar PDF
            </a>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white text-black text-xs font-extrabold uppercase rounded-xl border-2 border-black hover:bg-gray-100 transition"
            >
              Fechar
            </button>
          </div>
        </div>

        <div className="flex-grow bg-gray-100 p-2">
          <iframe
            src={`${pdfUrl}#toolbar=0`}
            title={title}
            className="w-full h-full border-2 border-black rounded-xl bg-white"
          />
        </div>
      </div>
    </div>
  );
}
