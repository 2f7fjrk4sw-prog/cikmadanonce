import React, { useState } from 'react';
import type { CloudSyncStatus } from '../types';
import { Modal } from './Modal';

interface CloudSyncModalProps {
  onClose: () => void;
  syncStatus: CloudSyncStatus;
  isSignedIn: boolean;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  isPaused: boolean;
  onTogglePause: () => void;
  onRefresh: () => Promise<void>;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  onClose,
  syncStatus,
  isSignedIn,
  lastSyncedAt,
  errorMessage,
  isPaused,
  onTogglePause,
  onRefresh,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };

  const localText = !isSignedIn
    ? 'Kayıtlar yalnızca bu tarayıcıda. Ekibinizle paylaşmak için giriş yapın.'
    : isPaused
      ? 'Bulut duraklatıldı. Kayıtlar şimdilik yalnızca bu tarayıcıda.'
      : 'Açık ekip yalnızca bu tarayıcıda. Ekip penceresindeki "Buluta yükle" ile paylaşabilirsiniz.';

  return (
    <Modal title="Kayıt durumu" onClose={onClose}>
      <p className={syncStatus === 'error' ? 'warn' : ''}>
        {syncStatus === 'synced' && 'Bu ekibin kayıtları bulutta. Yalnızca ekip üyeleri görüp düzenleyebilir.'}
        {syncStatus === 'syncing' && 'Değişiklikler buluta gönderiliyor.'}
        {syncStatus === 'connecting' && 'Buluta bağlanılıyor.'}
        {syncStatus === 'local' && localText}
        {syncStatus === 'error' && (errorMessage || 'Buluta bağlanılamadı. Değişiklikler bu cihazda duruyor.')}
      </p>
      {syncStatus === 'synced' && lastSyncedAt && <p className="mute">Son eşitleme: {lastSyncedAt}</p>}
      {isSignedIn && (
        <div className="form-end">
          <button type="button" className="btn" onClick={() => void refresh()} disabled={isRefreshing || isPaused}>
            {isRefreshing ? 'Yenileniyor' : 'Yenile'}
          </button>
          <button type="button" className="btn" onClick={onTogglePause}>
            {isPaused ? 'Bulutu başlat' : 'Bulutu duraklat'}
          </button>
        </div>
      )}
    </Modal>
  );
};
