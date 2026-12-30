import React, { useState } from 'react';
import type { ChecklistItem } from '../types';
import { initialChecklist } from '../data/launchChecklist';
import { Modal } from './Modal';

interface ChecklistSectionProps {
  checklist: ChecklistItem[];
  setChecklist: React.Dispatch<React.SetStateAction<ChecklistItem[]>>;
}

const PHASES: { id: ChecklistItem['phase']; label: string }[] = [
  { id: '6 Ay Önce', label: 'Çıkışa 6 ay kala' },
  { id: '3 Ay Önce', label: 'Çıkışa 3 ay kala' },
  { id: '1 Ay Önce', label: 'Çıkışa 1 ay kala' },
  { id: 'Çıkış Haftası', label: 'Çıkış haftası' },
  { id: 'Çıkış Sonrası', label: 'Çıkıştan sonra' },
];

export const ChecklistSection: React.FC<ChecklistSectionProps> = ({ checklist, setChecklist }) => {
  const [hideDone, setHideDone] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPhase, setNewPhase] = useState<ChecklistItem['phase']>('1 Ay Önce');
  const [newPriority, setNewPriority] = useState<ChecklistItem['priority']>('Önemli');
  const [newSteps, setNewSteps] = useState('');

  const doneCount = checklist.filter((item) => item.isDone).length;

  const toggle = (id: string) =>
    setChecklist(checklist.map((item) => (item.id === id ? { ...item, isDone: !item.isDone } : item)));

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const steps = newSteps.split('\n').map((s) => s.trim()).filter(Boolean);
    setChecklist([
      ...checklist,
      {
        id: `task-${Date.now()}`,
        task: newTitle.trim(),
        description: newDesc.trim(),
        phase: newPhase,
        priority: newPriority,
        isDone: false,
        howTo: steps.length > 0 ? { steps, proTip: '' } : undefined,
      },
    ]);
    setNewTitle('');
    setNewDesc('');
    setNewSteps('');
    setShowAddModal(false);
  };

  const reset = () => {
    if (window.confirm('İşaretler ve eklediğiniz görevler silinip liste ilk haline dönecek. Devam edilsin mi?')) {
      setChecklist(initialChecklist);
    }
  };

  return (
    <>
      <div className="band">
        <h1>Yapılacaklar</h1>
        <button type="button" className="btn" onClick={() => setShowAddModal(true)}>
          Görev ekle
        </button>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Biten görevler"
        aria-valuemin={0}
        aria-valuemax={checklist.length}
        aria-valuenow={doneCount}
      >
        <div style={{ width: `${checklist.length > 0 ? (doneCount / checklist.length) * 100 : 0}%` }} />
      </div>
      <div className="list-tools">
        <span>
          {checklist.length} görevden {doneCount} tanesi bitti
        </span>
        <label className="check">
          <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
          Bitenleri gizle
        </label>
        <button type="button" className="link" onClick={reset}>
          Listeyi sıfırla
        </button>
      </div>

      {PHASES.map(({ id: phase, label }) => {
        const items = checklist.filter((i) => i.phase === phase && !(hideDone && i.isDone));
        if (items.length === 0) return null;
        return (
          <section key={phase} className="phase">
            <h2>{label}</h2>
            <ul>
              {items.map((item) => {
                const isOpen = openId === item.id;
                return (
                  <li key={item.id} className={item.isDone ? 'task done' : 'task'}>
                    <label className="task-row">
                      <input type="checkbox" checked={item.isDone} onChange={() => toggle(item.id)} />
                      <span>
                        <strong>{item.task}</strong>
                        {item.priority === 'Kritik' && !item.isDone && <em>Şart</em>}
                        {item.description && <span className="task-desc">{item.description}</span>}
                      </span>
                    </label>
                    <div className="task-actions">
                      {item.howTo && (
                        <button
                          type="button"
                          className="link"
                          aria-expanded={isOpen}
                          onClick={() => setOpenId(isOpen ? null : item.id)}
                        >
                          {isOpen ? 'Kapat' : 'Nasıl yapılır?'}
                        </button>
                      )}
                      {item.id.startsWith('task-') && (
                        <button
                          type="button"
                          className="link"
                          onClick={() => setChecklist(checklist.filter((i) => i.id !== item.id))}
                        >
                          Sil
                        </button>
                      )}
                    </div>
                    {isOpen && item.howTo && (
                      <div className="task-help">
                        <ol>
                          {item.howTo.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                        {item.howTo.proTip && <p>{item.howTo.proTip}</p>}
                        {item.howTo.toolsOrLinks && <p className="mute">Gerekenler: {item.howTo.toolsOrLinks}</p>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {showAddModal && (
        <Modal title="Görev ekle" onClose={() => setShowAddModal(false)}>
          <form onSubmit={addTask} className="form">
            <label>
              Görev
              <input type="text" required autoFocus value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            </label>
            <div className="form-row">
              <label>
                Ne zaman?
                <select value={newPhase} onChange={(e) => setNewPhase(e.target.value as ChecklistItem['phase'])}>
                  {PHASES.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Önem
                <select value={newPriority} onChange={(e) => setNewPriority(e.target.value as ChecklistItem['priority'])}>
                  <option value="Kritik">Şart</option>
                  <option value="Önemli">Önemli</option>
                  <option value="Tavsiye">Olsa iyi olur</option>
                </select>
              </label>
            </div>
            <label>
              Açıklama (isteğe bağlı)
              <input type="text" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
            </label>
            <label>
              Adımlar (isteğe bağlı, her satıra bir tane)
              <textarea rows={3} value={newSteps} onChange={(e) => setNewSteps(e.target.value)} />
            </label>
            <div className="form-end">
              <button type="submit" className="btn main">Ekle</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
