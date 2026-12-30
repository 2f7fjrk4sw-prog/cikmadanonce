import React, { useState } from 'react';
import { formatDay, formatRange } from '../lib/dates';
import { areSalesKnown, localToday, nextFestBefore, saleOn, upcomingFestivals } from '../lib/steamCalendar';

interface GuideSectionProps {
  targetDate: string;
}

const RULES: { title: string; text: string }[] = [
  {
    title: 'Çıkış günü',
    text: 'Salı ya da perşembe, Türkiye saatiyle 20:00 civarı. Böylece hafta sonuna hız kazanmış girersiniz.',
  },
  {
    title: 'Fiyat',
    text: '4,99–7,99 dolar. Kararı grup verir; bu fiyata bir kişi oyunu arkadaşlarına da alabilir. 15 dolar ve üstü grubu ikna etmeyi zorlaştırır.',
  },
  {
    title: 'Çıkış indirimi',
    text: 'İlk 7–14 gün %10 ya da %15 verin. İstek listesine ekleyenlere bildirim gider.',
  },
  {
    title: 'İlk 10 inceleme',
    text: '10 inceleme gelene kadar mağaza sayfasında puan görünmez. Çıkış günü Discord’daki oyunculardan dürüst inceleme isteyin.',
  },
  {
    title: 'İlk 48 saat',
    text: 'Steam’in yeni çıkanlar vitrini ilk satış hızına bakar. Videoları ve yayıncı e-postalarını çıkış gününe toplayın.',
  },
  {
    title: 'Next Fest',
    text: 'Her oyun bir kez katılabilir. Dört kişiyle sorunsuz oynanan bir demonuz olmadan başvurmayın.',
  },
  {
    title: 'Yayıncılar',
    text: 'Tek key göndermeyin. Arkadaşlarıyla oynayabilmesi için en az dört key verin.',
  },
  {
    title: 'Oyunun kendisi',
    text: 'Yakınlık sesi, dost ateşi ve sakar fizik izlenecek anları üretir. Bunları kapatmayın, videolarda da bunları gösterin.',
  },
];

export const GuideSection: React.FC<GuideSectionProps> = ({ targetDate }) => {
  const [today] = useState(localToday);
  const sale = saleOn(targetDate);
  const nextFest = nextFestBefore(targetDate, today);
  const day = formatDay(targetDate);

  return (
    <>
      <div className="page-head">
        <h1>Steam takvimi</h1>
      </div>

      {sale ? (
        <p className="notice warn">
          {day}, {sale.name} dönemine denk geliyor ({formatRange(sale.startDate, sale.endDate)}). O günlerde vitrin
          indirimli oyunlarla doludur. Çıkışı indirimden sonraki haftaya alın.
        </p>
      ) : !areSalesKnown(targetDate) ? (
        <p className="notice warn">
          Valve, {day} dönemindeki büyük indirimleri henüz açıklamadı. Tarihi kesinleştirmeden önce Steamworks takvimine
          yeniden bakın.
        </p>
      ) : (
        <p className="notice">{day}, büyük bir Steam indirimiyle çakışmıyor.</p>
      )}
      {!nextFest && targetDate >= today && (
        <p className="notice warn">
          Çıkışınızdan önce katılabileceğiniz bir Next Fest görünmüyor. Oyun festival bittikten sonra çıkmalı; katılmak
          istiyorsanız çıkışı festival sonrasına alın.
        </p>
      )}

      <ul className="fests">
        {upcomingFestivals(today).map((fest) => (
          <li key={fest.id}>
            <div className="game-when">{formatRange(fest.startDate, fest.endDate)}</div>
            <div>
              <h3>{fest.name}</h3>
              <p>{fest.description}</p>
              <p>{fest.developerAction}</p>
            </div>
          </li>
        ))}
      </ul>

      <h2>Kısa kurallar</h2>
      <dl className="rules">
        {RULES.map((rule) => (
          <div key={rule.title}>
            <dt>{rule.title}</dt>
            <dd>{rule.text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
};
