import { ArrowRight, RotateCw } from 'lucide-react';
import './beaverState.css';

export default function BeaverState({ title, description, action, onAction, retry = false, compact = false }) {
  const ActionIcon = retry ? RotateCw : ArrowRight;
  return (
    <div className={`beaver-state${compact ? ' beaver-state-compact' : ''}`}>
      <div className="beaver-art" aria-hidden="true">
        <div className="beaver-shadow" />
        <div className="beaver-mascot">
          <i className="beaver-tail" />
          <i className="beaver-body" />
          <i className="beaver-ear beaver-ear-left" />
          <i className="beaver-ear beaver-ear-right" />
          <div className="beaver-head">
            <i className="beaver-eye beaver-eye-left" />
            <i className="beaver-eye beaver-eye-right" />
            <i className="beaver-teeth" />
            <i className="beaver-muzzle" />
            <i className="beaver-nose" />
          </div>
          <i className="beaver-paw beaver-paw-left" />
          <i className="beaver-paw beaver-paw-right" />
        </div>
      </div>
      <div>
        <div role="status">
          <p className="beaver-state-title">{title}</p>
          {description && <p className="beaver-state-description">{description}</p>}
        </div>
        {action && onAction && (
          <button type="button" className="beaver-state-action" onClick={onAction}>
            {action} <ActionIcon size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
