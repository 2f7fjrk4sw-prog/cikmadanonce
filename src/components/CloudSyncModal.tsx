import React, { useState } from 'react';
import { CloudCheck, CloudOff, RefreshCw, AlertCircle, X, Database } from 'lucide-react';
import type { CloudSyncStatus } from '../types';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncStatus: CloudSyncStatus;
  isSignedIn: boolean;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  isPaused?: boolean;
  onTogglePause?: () => void;
  onRefresh: () => Promise<void>;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  syncStatus,
  isSignedIn,
  lastSyncedAt,
  errorMessage,
  isPaused = false,
  onTogglePause,
  onRefresh,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!isOpen) return null;

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };

  return (
    <div className="clean-modal-backdrop" onClick={onClose}>
      <div className="clean-modal-card cloud-modal" onClick={(e) => e.stopPropagation()}>
        <div className="clean-modal-header">
          <div className="modal-title-with-ico">
            <Database size={20} className="primary-ico" />
            <h3>Ekip Bulut Senkronizasyonu (Canlı Veritabanı)</h3>
          </div>
          <button className="clean-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="clean-modal-body">
          {/* Status Banner */}
          <div className={`cloud-status-banner ${syncStatus}`}>
            {syncStatus === 'synced' && (
              <>
                <CloudCheck size={24} className="status-ico success" />
                <div>
                  <strong>Canlı Senkronizasyon Aktif</strong>
                  <p>Bu ekibin kayıtları bulutta. Yalnızca ekip üyeleri görüp düzenleyebilir.</p>
                  {lastSyncedAt && <small>Son Eşitleme: {lastSyncedAt}</small>}
                </div>
              </>
            )}

            {syncStatus === 'syncing' && (
              <>
                <RefreshCw size={24} className="status-ico spin" />
                <div>
                  <strong>Buluta Gönderiliyor...</strong>
                  <p>Yaptığınız değişiklikler ekip veritabanına aktarılıyor.</p>
                </div>
              </>
            )}

            {syncStatus === 'connecting' && (
              <>
                <RefreshCw size={24} className="status-ico spin" />
                <div>
                  <strong>Buluta Bağlanılıyor...</strong>
                  <p>Son veriler sunucudan çekiliyor.</p>
                </div>
              </>
            )}

            {syncStatus === 'local' && (
              <>
                <CloudOff size={24} className="status-ico neutral" />
                <div>
                  <strong>Yerel Mod (Tek Cihaz)</strong>
                  <p>
                    {!isSignedIn && 'Kayıtlar yalnızca bu tarayıcıda. Ekibinizle paylaşmak için giriş yapın.'}
                    {isSignedIn && isPaused && 'Bulut duraklatıldı. Kayıtlar şimdilik yalnızca bu tarayıcıda.'}
                    {isSignedIn && !isPaused && 'Açık ekip yalnızca bu tarayıcıda. Ekip penceresindeki "Buluta Yükle" ile paylaşabilirsiniz.'}
                  </p>
                </div>
              </>
            )}

            {syncStatus === 'error' && (
              <>
                <AlertCircle size={24} className="status-ico danger" />
                <div>
                  <strong>Bağlantı Uyarısı</strong>
                  <p>{errorMessage || 'Veritabanına bağlanılamadı. Lütfen ayarlarınızı kontrol edin.'}</p>
                </div>
              </>
            )}
          </div>

          {isSignedIn && (
            <div className="cloud-active-details">
              <div className="cloud-active-actions">
                <button
                  className="clean-btn secondary btn-sm"
                  onClick={handleManualRefresh}
                  disabled={isRefreshing || isPaused}
                >
                  <RefreshCw size={14} className={isRefreshing ? 'spin' : ''} />
                  Verileri Yenile
                </button>
                {onTogglePause && (
                  <button
                    className={`clean-btn btn-sm ${isPaused ? 'primary' : 'secondary'}`}
                    onClick={onTogglePause}
                  >
                    {isPaused ? 'Bulutu Başlat' : 'Bulutu Duraklat'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
