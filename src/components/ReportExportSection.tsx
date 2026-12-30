import React, { useState, useMemo, useRef } from 'react';
import type { CompetitorGame, ChecklistItem } from '../types';
import { initialSocialTemplates } from '../data/socialTemplates';
import { pitchTemplates } from './../data/pitchTemplates';
import { localToday, upcomingFestivals } from '../lib/steamCalendar';
import { formatRelease, getReleaseTiming } from '../lib/releaseTiming';
import { formatDay, formatRange } from '../lib/dates';
import { CopyButton } from './CopyButton';

interface ReportExportSectionProps {
  teamName?: string;
  myGameTitle: string;
  setMyGameTitle: (title: string) => void;
  targetDate: string;
  setTargetDate: (date: string) => void;
  competitors: CompetitorGame[];
  setCompetitors: React.Dispatch<React.SetStateAction<CompetitorGame[]>>;
  checklist: ChecklistItem[];
  setChecklist: React.Dispatch<React.SetStateAction<ChecklistItem[]>>;
}

export const ReportExportSection: React.FC<ReportExportSectionProps> = ({
  teamName,
  myGameTitle,
  setMyGameTitle,
  targetDate,
  setTargetDate,
  competitors,
  setCompetitors,
  checklist,
  setChecklist,
}) => {
  const doneCount = checklist.filter((i) => i.isDone).length;

  // Report inclusion toggles
  const [includeOverview, setIncludeOverview] = useState(true);
  const [includeRadar, setIncludeRadar] = useState(true);
  const [includeChecklist, setIncludeChecklist] = useState(true);
  const [includeChecklistGuides, setIncludeChecklistGuides] = useState(true);
  const [includeSocial, setIncludeSocial] = useState(true);
  const [includePitch, setIncludePitch] = useState(true);
  const [includeFestivals, setIncludeFestivals] = useState(true);

  // Status feedback
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [reportDate] = useState(() => new Date().toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' }));
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compile Markdown Document
  const markdownContent = useMemo(() => {
    const lines: string[] = [];

    lines.push(`# ${myGameTitle}: çıkış planı`);
    lines.push(`Rapor tarihi: ${reportDate}`);
    lines.push(``);

    // 1. Overview
    if (includeOverview) {
      const risky = competitors.filter((c) => getReleaseTiming(c, targetDate).isRisky);
      lines.push(`## Genel durum`);
      if (teamName) lines.push(`- Ekip: ${teamName}`);
      lines.push(`- Hedef çıkış: ${formatDay(targetDate)}`);
      lines.push(`- Yapılacaklar: ${checklist.length} görevden ${doneCount} tanesi bitti`);
      lines.push(`- Aynı hafta çıkan büyük oyunlar: ${risky.length > 0 ? risky.map((c) => c.title).join(', ') : 'yok'}`);
      lines.push(``);
    }

    // 2. Competitor Radar
    if (includeRadar) {
      lines.push(`## Rakip oyunlar`);
      lines.push(``);
      lines.push(`| Oyun | Geliştirici | Çıkış | Fark | İstek listesi | Durum |`);
      lines.push(`| :--- | :--- | :--- | :--- | :--- | :--- |`);

      competitors.forEach((c) => {
        const { diffDays: diff, isRisky, mayCollide } = getReleaseTiming(c, targetDate);
        const diffText = diff === null ? '—' : diff === 0 ? 'Aynı gün' : diff > 0 ? `+${diff} gün` : `${diff} gün`;
        const risk = isRisky
          ? 'Aynı hafta'
          : mayCollide
          ? 'Aynı dönemde çıkabilir'
          : diff === null
          ? 'Günü belli değil'
          : Math.abs(diff) <= 14
          ? 'Yakın'
          : 'Uzak';

        lines.push(`| ${c.title} | ${c.developer} | ${c.releaseDate ? formatDay(c.releaseDate) : formatRelease(c)} | ${diffText} | ${c.wishlistTier} | ${risk} |`);
      });
      lines.push(``);
    }

    // 3. Roadmap & Checklist
    if (includeChecklist) {
      lines.push(`## Yapılacaklar`);
      lines.push(`${checklist.length} görevden ${doneCount} tanesi bitti.`);
      lines.push(``);

      const phases: ChecklistItem['phase'][] = [
        '6 Ay Önce',
        '3 Ay Önce',
        '1 Ay Önce',
        'Çıkış Haftası',
        'Çıkış Sonrası',
      ];

      phases.forEach((phase) => {
        const items = checklist.filter((i) => i.phase === phase);
        if (items.length > 0) {
          lines.push(`### ${phase}`);
          items.forEach((item) => {
            const mark = item.isDone ? '[x]' : '[ ]';
            lines.push(`- ${mark} ${item.task}`);
            if (item.description) lines.push(`  - ${item.description}`);

            if (includeChecklistGuides && item.howTo) {
              item.howTo.steps.forEach((st, sIdx) => {
                lines.push(`    ${sIdx + 1}. ${st}`);
              });
              if (item.howTo.proTip) {
                lines.push(`    - İpucu: ${item.howTo.proTip}`);
              }
              if (item.howTo.toolsOrLinks) {
                lines.push(`    - Gerekenler: ${item.howTo.toolsOrLinks}`);
              }
            }
          });
          lines.push(``);
        }
      });
    }

    // 4. Social Media
    if (includeSocial) {
      lines.push(`## Video fikirleri`);
      lines.push(``);

      initialSocialTemplates.forEach((tpl) => {
        lines.push(`### ${tpl.title}`);
        lines.push(`- Ekrandaki yazı: "${tpl.hookText.replace(/\[Oyun Adı\]/g, myGameTitle)}"`);
        lines.push(`- Ses: ${tpl.audioIdea}`);
        lines.push(`- Video:`);
        tpl.videoScenario.replace(/\[Fiyat\]/g, '6.99').split('\n').forEach((sc) => {
          lines.push(`  ${sc}`);
        });
        lines.push(`- Paylaşım metni:`);
        lines.push(`> ${tpl.captionTemplate.replace(/\[Oyun Adı\]/g, myGameTitle).replace(/\[Fiyat\]/g, '6.99').split('\n').join('\n> ')}`);
        lines.push(`- Etiketler: ${tpl.hashtags.join(' ')}`);
        lines.push(``);
      });
    }

    // 5. Pitch Templates
    if (includePitch) {
      lines.push(`## Hazır mesajlar`);
      pitchTemplates.slice(0, 3).forEach((tpl) => {
        lines.push(`### ${tpl.title}`);
        lines.push(`Konu: ${tpl.subject.replace(/\[Oyununuzun Adı\]/g, myGameTitle).replace(/\[Oyun Adı\]/g, myGameTitle)}`);
        lines.push(``);
        lines.push(`\`\`\``);
        lines.push(
          tpl.templateBody
            .replace(/\[Oyununuzun Adı\]/g, myGameTitle)
            .replace(/\[Oyun Adı\]/g, myGameTitle)
            .replace(/\[Fiyat\]/g, '6.99')
        );
        lines.push(`\`\`\``);
        lines.push(``);
      });
    }

    // 6. Steam Festivals
    if (includeFestivals) {
      lines.push(`## Steam takvimi`);
      upcomingFestivals(localToday()).forEach((f) => {
        lines.push(`- ${f.name}, ${formatRange(f.startDate, f.endDate)}`);
        lines.push(`  - ${f.developerAction}`);
      });
      lines.push(``);
    }

    return lines.join('\n');
  }, [
    teamName,
    myGameTitle,
    targetDate,
    reportDate,
    doneCount,
    competitors,
    checklist,
    includeOverview,
    includeRadar,
    includeChecklist,
    includeChecklistGuides,
    includeSocial,
    includePitch,
    includeFestivals,
  ]);

  // Download Markdown file (.md)
  const handleDownloadMarkdown = () => {
    const filename = `${myGameTitle.replace(/[^a-zA-Z0-9_\u00C0-\u017F-]/g, '_')}_Lansman_Raporu.md`;
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Trigger browser print to PDF
  const handlePrintPDF = () => {
    window.print();
  };

  // Export full JSON Backup
  const handleExportJSON = () => {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      myGameTitle,
      targetDate,
      competitors,
      checklist,
    };

    const filename = `${myGameTitle.replace(/[^a-zA-Z0-9_\u00C0-\u017F-]/g, '_')}_Yedek.json`;
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Import JSON Backup
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.myGameTitle) setMyGameTitle(parsed.myGameTitle);
        if (parsed.targetDate) setTargetDate(parsed.targetDate);
        if (Array.isArray(parsed.competitors)) {
          setCompetitors(parsed.competitors);
        }
        if (Array.isArray(parsed.checklist)) {
          setChecklist(parsed.checklist);
        }
        setBackupStatus('Yedek geri yüklendi.');
        setTimeout(() => setBackupStatus(null), 3000);
      } catch {
        setBackupStatus('Bu dosya okunamadı. JSON yedeği seçin.');
        setTimeout(() => setBackupStatus(null), 3000);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const sections: { label: string; value: boolean; set: (value: boolean) => void }[] = [
    { label: 'Genel durum', value: includeOverview, set: setIncludeOverview },
    { label: 'Rakip oyunlar', value: includeRadar, set: setIncludeRadar },
    { label: 'Yapılacaklar', value: includeChecklist, set: setIncludeChecklist },
    { label: 'Görevlerin adımları', value: includeChecklistGuides, set: setIncludeChecklistGuides },
    { label: 'Video fikirleri', value: includeSocial, set: setIncludeSocial },
    { label: 'Hazır mesajlar', value: includePitch, set: setIncludePitch },
    { label: 'Steam takvimi', value: includeFestivals, set: setIncludeFestivals },
  ];

  return (
    <>
      <div className="no-print">
        <div className="page-head">
          <h1>Rapor</h1>
          <div className="head-actions">
            <CopyButton text={markdownContent} label="Kopyala" />
            <button type="button" className="btn" onClick={handleDownloadMarkdown}>
              İndir
            </button>
            <button type="button" className="btn main" onClick={handlePrintPDF}>
              Yazdır / PDF
            </button>
          </div>
        </div>
        <fieldset className="choices">
          <legend>Rapora girecekler</legend>
          {sections.map((section) => (
            <label key={section.label} className="check">
              <input type="checkbox" checked={section.value} onChange={(e) => section.set(e.target.checked)} />
              {section.label}
            </label>
          ))}
        </fieldset>
      </div>

      <pre className="report">{markdownContent}</pre>

      <section className="no-print">
        <h2>Yedek</h2>
        <p>
          Oyununuzu, takip listenizi ve görevlerinizi dosya olarak saklayın. Geri yüklemek, şu anki kayıtların yerine
          dosyadakileri koyar.
        </p>
        <div className="form-end">
          <button type="button" className="btn" onClick={handleExportJSON}>
            Yedek indir
          </button>
          <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
            Yedekten geri yükle
          </button>
          <input type="file" ref={fileInputRef} hidden accept=".json" onChange={handleImportJSON} />
          {backupStatus && <span role="status">{backupStatus}</span>}
        </div>
      </section>
    </>
  );
};
