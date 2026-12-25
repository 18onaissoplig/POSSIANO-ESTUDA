import { useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallCard() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0D7A5F]/10 text-[#0D7A5F] dark:text-[#34D399] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-sm text-[#0F1729] dark:text-[#F1F5F9]">
              Usar sem internet no telemóvel
            </h3>
            <p className="text-xs text-[#526071] dark:text-[#94A3B8] mt-0.5 leading-relaxed">
              Instala o Possiano Estuda no ecrã inicial para treinar mesmo com dados desligados.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowGuide(true);
            }
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#0F1729] text-white hover:bg-[#1E293B] dark:bg-[#F1F5F9] dark:text-[#0F1729] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isInstallable ? 'Instalar app' : isIOS ? 'Instalar no iPhone' : 'Como instalar'}</span>
        </button>
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E6EC] dark:border-[#222E3F] bg-white dark:bg-[#131B26] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h3 id="pwa-guide-title" className="font-display text-lg font-semibold text-[#0F1729] dark:text-[#F1F5F9]">
                Instalar Possiano Estuda
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#526071] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] cursor-pointer"
                aria-label="Fechar guia"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-3 text-sm text-[#334155] dark:text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                <li>
                  Toca no botão <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> Partilhar</strong> na barra do Safari.
                </li>
                <li>Desce até encontrares <strong>Adicionar ao Ecrã Principal</strong>.</li>
                <li>Confirma tocando em <strong>Adicionar</strong>.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-sm text-[#334155] dark:text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                <li>Abre o menu do navegador (três pontos no canto superior).</li>
                <li>Escolhe <strong>Instalar aplicação</strong> ou <strong>Adicionar ao ecrã inicial</strong>.</li>
                <li>Depois de instalado, todas as questões ficam guardadas offline!</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0D7A5F] text-white text-sm font-semibold hover:bg-[#0A624C] transition-colors cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
