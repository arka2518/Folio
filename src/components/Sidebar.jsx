import React, { useRef } from 'react';
import folioLogo from '../assets/Folio.svg';
import overview from '../assets/overview.svg';
import transactions from '../assets/transactions.svg';
import scanBill from '../assets/scan_bill.svg';
import insights from '../assets/insights.svg';
import assistant from '../assets/assistant.svg';
import settings from '../assets/settings.svg';

export const navigation = [
  ['overview', 'Overview', overview],
  ['transactions', 'Transactions', transactions],
  ['scan', 'Scan a bill', scanBill],
  ['insights', 'Insights', insights],
  ['assistant', 'AI assistant', assistant],
  ['settings', 'Settings', settings],
];

export const accountPreferencesRoute = 'settings/profile';
const minSidebarWidth = 232;
const maxSidebarWidth = 360;

export function clampSidebarWidth(width) {
  return Math.min(maxSidebarWidth, Math.max(minSidebarWidth, width));
}

function SidebarResizeHandle({ width, onResize, onResizeEnd }) {
  const drag = useRef(null);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, startX: event.clientX, startWidth: width, width };
    onResize(width);
  }

  function move(event) {
    const active = drag.current;
    if (active?.pointer !== event.pointerId) return;
    active.width = clampSidebarWidth(active.startWidth + event.clientX - active.startX);
    onResize(active.width);
  }

  function finish(event, commit) {
    const active = drag.current;
    if (active?.pointer !== event.pointerId) return;
    drag.current = null;
    onResizeEnd(commit ? active.width : null);
  }

  function resizeWithKey(event) {
    if (drag.current) return;
    const nextWidth = {
      ArrowLeft: width - 12,
      ArrowRight: width + 12,
      Home: minSidebarWidth,
      End: maxSidebarWidth,
    }[event.key];
    if (typeof nextWidth !== 'number') return;
    event.preventDefault();
    onResizeEnd(clampSidebarWidth(nextWidth));
  }

  return <div
    className="sidebar-resize-handle"
    role="separator"
    tabIndex={0}
    aria-label="Resize sidebar"
    aria-controls="navigation"
    aria-orientation="vertical"
    aria-valuemin={minSidebarWidth}
    aria-valuemax={maxSidebarWidth}
    aria-valuenow={width}
    onPointerDown={start}
    onPointerMove={move}
    onPointerUp={(event) => finish(event, true)}
    onPointerCancel={(event) => finish(event, false)}
    onLostPointerCapture={(event) => finish(event, false)}
    onKeyDown={resizeWithKey}
  />;
}

export function IconButton({ icon: Icon, label, ...props }) {
  return <button className="icon-button" title={label} aria-label={label} {...props}><Icon size={17} /></button>;
}

function SidebarIcon({ size = 24, color = '#b9bdb2', strokeWidth = 2, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      style={{ strokeWidth }}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.25" y="2.25" width="19.8" height="19.8" rx="5.0" />
      <path d="M9.75 2.25v19.5" />
    </svg>
  );
}

export default function Sidebar({ page, profile, collapsed, setCollapsed, drawer, onCloseDrawer, go, width, onResize, onResizeEnd }) {
  const displayName = profile.name?.trim() || 'Personal ledger';

  function openBrand(event) {
    event.preventDefault();
    if (collapsed) setCollapsed(false);
    else go('overview');
  }

  return <>
    {drawer && <button tabIndex={-1} className="scrim" aria-label="Close navigation" onClick={onCloseDrawer}/>}
    <div className="sidebar-shell">
      <aside className="sidebar" id="navigation">
        <div className="sidebar-heading">
          <a className="brand" href="#overview" onClick={openBrand} aria-label={collapsed ? 'Open Folio sidebar' : 'Folio overview'}>
            <img className="brand-mark" src={folioLogo} alt="" width={42} height={42}/>
            <span className="brand-text"><strong>Folio</strong><small>Expense workspace</small></span>
          </a>
          <IconButton
            icon={SidebarIcon}
            label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          />
        </div>
        <nav aria-label="Main navigation">
          {navigation.map(([id, name, icon]) => (
            <a
              href={'#' + id}
              key={id}
              title={collapsed ? name : undefined}
              aria-current={page === id ? 'page' : undefined}
              onClick={(event) => { event.preventDefault(); go(id); }}
            >
              <img src={icon} alt="" className="nav-icon" width={22} height={22}/>
              <span>{name}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <a
            className="workspace"
            href={'#' + accountPreferencesRoute}
            aria-label={`Account preferences for ${displayName}`}
            title="Account preferences"
            onClick={(event) => { event.preventDefault(); go(accountPreferencesRoute); }}
          >
            <span className="avatar" aria-hidden="true">
              {profile.photo ? <img src={profile.photo} alt=""/> : displayName[0].toLocaleUpperCase()}
            </span>
            <span className="workspace-text"><strong title={displayName}>{displayName}</strong><small>Private workspace</small></span>
          </a>
        </div>
      </aside>
      {!collapsed && <SidebarResizeHandle {...{width, onResize, onResizeEnd}}/>}
    </div>
  </>;
}
