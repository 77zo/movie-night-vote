import { useCallback, useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useRoom } from '../hooks/useRoom';
import { useRaffle } from '../hooks/useRaffle';
import { useClipboard, useDocumentTitle } from '../hooks/common';
import { useI18n, useToast, useAuth } from '../context/AppContext';
import { initials, count } from '../utils/initials';
import { CheckIcon, CopyIcon, LinkIcon, CrownIcon } from '../components/Icons';
import { Modal } from '../components/UI';
import Catalog from '../components/Catalog';
import HostControls from '../components/HostControls';
import Deadline, { useRemaining } from '../components/Deadline';
import WinnerSpotlight from '../components/WinnerSpotlight';
import RafflePanel from '../components/RafflePanel';
import NomineeItem from '../components/NomineeItem';
export default function Room() {
  const { code } = useParams(),
    { user } = useAuth(),
    { lang, t, tr } = useI18n(),
    toast = useToast();
  const { data, network, error, pending, act, optimistic } = useRoom(code);
  const seconds = useRemaining(data);
  const { raffleActiveId, raffleDone, replayRaffle } = useRaffle(data);
  const [copiedType, copyText] = useClipboard(() =>
    toast(tr('Copy failed. Select the code manually.', 'تعذّر النسخ، حدد الكود يدويًا')),
  );
  useEffect(() => {
    if (copiedType) toast(t.copied);
  }, [copiedType, t, toast]);
  const [showQR, qr] = useState(false),
    [dialog, ask] = useState(null);
  const run = useCallback(
    (op, title, extra) => (op === 'open' ? act(op, extra) : ask({ op, title, extra })),
    [act],
  );
  const nominate = useCallback((movie) => act('nominate', { movie }), [act]);
  useDocumentTitle(data?.room.title || t.openingRoom);
  if (!data) {
    return (
      <div className="panel">
        <p className="status-msg" role="status">
          {network || t.openingRoom}
        </p>
      </div>
    );
  }

  const { room, nominees, memberCount, members = [], winner, tieBroken, tiedNominees = [] } = data;
  const myVote = optimistic ?? data.myVote;
  const host = room.host === user.id;
  const closed = room.phase === 'closed';
  const totalVotes = closed ? nominees.reduce((sum, n) => sum + Number(n.total || 0), 0) : 0;
  const votedCount = members.filter((m) => m.hasVoted).length;
  const inviteLink = window.location.href.split('#')[0] + '#/room/' + code;

  return (
    <>
      <header className="marquee room-marquee">
        <div className="room-top-meta">
          <Link to="/" className="back-link">
            {t.allRooms}
          </Link>
          <span className="eyebrow">
            {t.round} {room.round_no.toLocaleString(lang)} · {count(memberCount, lang, 'members')}
          </span>
        </div>

        <div className="room-header-row">
          <div>
            <h1>{room.title}</h1>
            <div className="stepper" role="group" aria-label={tr('Room progress', 'مراحل الغرفة')}>
              <span
                aria-current={room.phase === 'nominating' ? 'step' : undefined}
                className={`step ${room.phase === 'nominating' ? 'active' : 'done'}`}
              >
                {t.stepNominate}
              </span>
              <span className="step-sep">→</span>
              <span
                aria-current={room.phase === 'voting' ? 'step' : undefined}
                className={`step ${room.phase === 'voting' ? 'active' : closed ? 'done' : ''}`}
              >
                {t.stepVote}
              </span>
              <span className="step-sep">→</span>
              <span
                aria-current={room.phase === 'closed' ? 'step' : undefined}
                className={`step ${closed ? 'active done' : ''}`}
              >
                {t.stepWinner}
              </span>
            </div>
          </div>

          <div className="invite-box">
            <button className="copy-btn" onClick={() => qr(true)}>
              QR
            </button>
            {navigator.share && (
              <button
                className="copy-btn"
                onClick={() =>
                  navigator.share({ title: room.title, url: inviteLink }).catch((e) => {
                    if (e.name !== 'AbortError') toast(e.message);
                  })
                }
              >
                {tr('Share', 'مشاركة')}
              </button>
            )}
            {showQR && (
              <Modal title={t.inviteCode} close={() => qr(false)}>
                <QRCodeSVG value={inviteLink} size={200} marginSize={4} />
                <p dir="ltr">{inviteLink}</p>
              </Modal>
            )}
            <small>{t.inviteCodeLabel}</small>
            <div className="invite-code-row">
              <strong dir="ltr">{code}</strong>
              <button type="button" className="copy-btn" onClick={() => copyText(code, 'code')}>
                {copiedType === 'code' ? (
                  <>
                    <CheckIcon /> {t.copied}
                  </>
                ) : (
                  <>
                    <CopyIcon /> {t.copyCode}
                  </>
                )}
              </button>
              <button
                type="button"
                className="copy-btn"
                onClick={() => copyText(inviteLink, 'link')}
              >
                {copiedType === 'link' ? (
                  <>
                    <CheckIcon /> {t.copied}
                  </>
                ) : (
                  <>
                    <LinkIcon /> {t.copyLink}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {(error || network) && (
        <p className="alert" role="alert">
          {error || network}
        </p>
      )}

      <div className="row">
        <span role="status">
          {network
            ? null
            : '● ' +
              tr('Updated', 'آخر تحديث') +
              ' ' +
              new Date(data.received).toLocaleTimeString(lang)}
        </span>
        {host ? (
          <button
            className="btn-ghost"
            onClick={() =>
              run('delete_room', tr('Delete this room and its history?', 'حذف الغرفة وسجلّها؟'))
            }
          >
            {tr('Delete room', 'حذف الغرفة')}
          </button>
        ) : (
          <button
            disabled={room.phase === 'voting'}
            className="btn-ghost"
            onClick={() => run('leave', tr('Leave room?', 'مغادرة الغرفة؟'))}
          >
            {tr('Leave', 'مغادرة')}
          </button>
        )}
      </div>
      {dialog && (
        <Modal
          title={dialog.title}
          close={() => ask(null)}
          confirm={() => act(dialog.op, dialog.extra)}
        />
      )}
      {data.history.length > 0 && (
        <details>
          <summary>{tr('Past winners', 'الفائزون السابقون')}</summary>
          {data.history.map((h) => (
            <p key={h.round_no}>
              {t.round} {h.round_no} · {h.title} · {count(h.total, lang)}
            </p>
          ))}
        </details>
      )}
      <div className="sr" aria-live="polite">
        {room.phase === 'voting'
          ? t.castYourVote + ' ' + t.votedProgress(votedCount, memberCount)
          : closed
            ? t.phaseClosed
            : t.phaseNominating}
      </div>
      <section className="panel members-panel">
        <div className="section-head">
          <h2>{t.inThisRoom}</h2>
          <span className="count-pill">{memberCount}</span>
        </div>
        <ul className="members-list">
          {members.map((m) => {
            const isMe = m.id === user.id;
            return (
              <li key={m.id} className={`member-chip ${isMe ? 'is-me' : ''}`}>
                <span className="avatar sm">{initials(m.name)}</span>
                <span className="member-name">{m.name}</span>
                {host && !isMe && (
                  <details>
                    <summary>{tr('Manage', 'إدارة')}</summary>
                    <button
                      className="btn-ghost"
                      onClick={() =>
                        run('transfer', tr('Transfer hosting to ', 'نقل الاستضافة إلى ') + m.name, {
                          member: m.id,
                        })
                      }
                    >
                      {tr('Transfer', 'نقل الاستضافة')}
                    </button>
                    <button
                      disabled={room.phase === 'voting'}
                      className="btn-ghost"
                      onClick={() =>
                        run(
                          'remove_member',
                          tr('Remove and block rejoining', 'إزالة ومنع العودة') + ' · ' + m.name,
                          { member: m.id },
                        )
                      }
                    >
                      {t.removeBtn}
                    </button>
                  </details>
                )}
                {m.isHost && (
                  <span className="badge badge-host" title={t.hostBadge}>
                    <CrownIcon /> {t.hostBadge}
                  </span>
                )}
                {isMe && <span className="badge badge-you">{t.youBadge}</span>}
                {room.phase === 'voting' && m.hasVoted && (
                  <span className="badge badge-voted">
                    <CheckIcon /> {t.votedBadge}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {host && data.blocked?.length > 0 && (
          <details>
            <summary>{tr('Removed members', 'الأعضاء المستبعدون')}</summary>
            {data.blocked.map((m) => (
              <div key={m.id} className="row">
                <bdi>{m.name}</bdi>
                <button
                  className="btn-ghost"
                  onClick={() =>
                    run('allow_member', tr('Allow rejoining', 'السماح بالعودة') + ' · ' + m.name, {
                      member: m.id,
                    })
                  }
                >
                  {tr('Allow rejoining', 'السماح بالعودة')}
                </button>
              </div>
            ))}
          </details>
        )}
      </section>

      {/* Tie-Breaker Raffle Banner */}
      {closed && tieBroken && tiedNominees.length > 1 && (
        <RafflePanel {...{ tiedNominees, winner, raffleActiveId, raffleDone, replayRaffle }} />
      )}

      {/* Winner Spotlight Card */}
      {closed && winner && raffleDone && (
        <WinnerSpotlight winner={winner} tieBroken={tieBroken} code={code} />
      )}

      {/* Ballot / Shortlist Section */}
      <section className="panel ballot">
        <div className="row ballot-head">
          <div>
            <h2>
              {closed ? t.finalTally : room.phase === 'voting' ? t.castYourVote : t.roomShortlist}
            </h2>
            {room.phase === 'nominating' && <p className="muted-sub">{t.nominatingHint}</p>}
            {room.phase === 'voting' && (
              <p className="muted-sub">
                {t.votingHint} · <strong>{t.votedProgress(votedCount, memberCount)}</strong>
              </p>
            )}
          </div>
        </div>

        {host && <HostControls {...{ room, run, nominees, winner, pending }} />}
        {room.voting_ends_at && <Deadline seconds={seconds} />}
        {closed && !winner && (
          <p role="status">
            {tr(
              'Tie · waiting for the host to draw or start a revote.',
              'تعادل · بانتظار اختيار المضيف للقرعة أو إعادة التصويت',
            )}
          </p>
        )}
        {nominees.length === 0 ? (
          <div className="empty-state">
            <p>{t.noNominees}</p>
          </div>
        ) : (
          <ul className="nominee-list">
            {nominees.map((n) => (
              <NomineeItem
                expired={seconds === 0}
                key={n.id}
                {...{ n, totalVotes, myVote, host, act, run, pending, closed, winner, raffleDone }}
                uid={user.id}
                phase={room.phase}
              />
            ))}{' '}
          </ul>
        )}
      </section>

      {room.phase === 'nominating' && (
        <Catalog nominate={nominate} nominees={nominees} pending={pending} />
      )}
    </>
  );
}
