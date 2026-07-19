import { Droppable } from '@hello-pangea/dnd';
import TaskCard from './TaskCard';
import './Column.css';

export default function Column({ id, title, tasks, membersById, onOpenTask, onAddTask }) {
  return (
    <div className="column">
      <div className="column-head">
        <span className={`column-dot column-dot-${id}`} />
        <h3>{title}</h3>
        <span className="column-count mono">{tasks.length}</span>
      </div>
      <Droppable droppableId={id}>
        {(provided, snapshot) => (
          <div
            className={`column-body ${snapshot.isDraggingOver ? 'column-body-over' : ''}`}
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                assignee={task.assigneeId ? membersById[task.assigneeId] : null}
                onOpen={onOpenTask}
              />
            ))}
            {provided.placeholder}
            {tasks.length === 0 && (
              <div className="column-empty mono">Drop a ticket here</div>
            )}
          </div>
        )}
      </Droppable>
      <button className="column-add" onClick={() => onAddTask(id)}>
        + Add ticket
      </button>
    </div>
  );
}
