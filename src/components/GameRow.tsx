import React from 'react';

interface GameRowProps {
  title: string;
  developer: string;
  description?: string;
  link: string;
  image?: string;
  when: string;
  /** Steam'de tarih değiştiyse önceki tarih */
  previously?: string;
  note?: string;
  isWarning?: boolean;
  children?: React.ReactNode;
}

export const GameRow: React.FC<GameRowProps> = ({
  title, developer, description, link, image, when, previously, note, isWarning, children,
}) => (
  <li className="game-row">
    <div className="game-when">
      {when}
      {previously && <small>Önceki: {previously}</small>}
    </div>
    <div className="game-art">
      {image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
    </div>
    <div className="game-text">
      <h3>
        <a href={link} target="_blank" rel="noreferrer">{title}</a> <span>{developer}</span>
      </h3>
      {description && <p>{description}</p>}
    </div>
    <div className="game-side">
      {note && <span className={isWarning ? 'warn' : ''}>{note}</span>}
      {children}
    </div>
  </li>
);
