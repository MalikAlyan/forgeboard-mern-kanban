import { Draggable } from '@hello-pangea/dnd';
import './TaskCard.css';

const PRIORITY_COLORS = {
  low: 'var(--forge-green)',
  medium: 'var(--amber-deep)',
  high: '#C9482B',
  urgent: 'var(--signal-red)',
};

function initialsOf(name = '') {
  return name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

export default function TaskCard({ task, index, assignee, onOpen }) {
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          className={`ticket ${snapshot.isDragging ? 'ticket-dragging' : ''}`}
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onOpen(task)}
        >
          <span className="ticket-rivet" style={{ background: PRIORITY_COLORS[task.priority] }} />
          <div className="ticket-holes">
            <span />
            <span />
          </div>
          <div className="ticket-body">
            <div className="ticket-top">
              <span className="ticket-priority mono" style={{ color: PRIORITY_COLORS[task.priority] }}>
                {task.priority}
              </span>
              {task.commentCount > 0 && (
                <span className="ticket-comments mono">💬 {task.commentCount}</span>
              )}
            </div>
            <h4 className="ticket-title">{task.title}</h4>
            {task.description && <p className="ticket-desc">{task.description}</p>}
            <div className="ticket-foot">
              <span className={`ticket-due mono ${overdue ? 'ticket-due-late' : ''}`}>
                {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
              </span>
              {assignee ? (
                <span className="ticket-avatar" style={{ background: assignee.avatarColor }} title={assignee.name}>
                  {initialsOf(assignee.name)}
                </span>
              ) : (
                <span className="ticket-avatar ticket-avatar-empty" title="Unassigned">?</span>
              )}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
