import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DragDropContext } from '@hello-pangea/dnd';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import Column from '../components/Column';
import TaskModal from '../components/TaskModal';
import MembersModal from '../components/MembersModal';
import './Board.css';

const COLUMNS = [
  { id: 'todo', title: 'Todo' },
  { id: 'inprogress', title: 'In Progress' },
  { id: 'review', title: 'Review' },
  { id: 'done', title: 'Done' },
];

export default function Board() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const [activeTask, setActiveTask] = useState(null);
  const [newTaskColumn, setNewTaskColumn] = useState(null);
  const [showMembers, setShowMembers] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [projectRes, tasksRes, usersRes] = await Promise.all([
        client.get(`/projects/${projectId}`),
        client.get(`/tasks`, { params: { projectId } }),
        client.get('/users'),
      ]);
      setProject(projectRes.data.project);
      setTasks(tasksRes.data.tasks);
      setAllUsers(usersRes.data.users);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load this project.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const membersById = useMemo(() => {
    const map = {};
    allUsers.forEach((u) => { map[u.id] = u; });
    return map;
  }, [allUsers]);

  const members = useMemo(() => {
    if (!project) return [];
    return allUsers.filter((u) => project.memberIds.includes(u.id));
  }, [allUsers, project]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) &&
          !(t.description || '').toLowerCase().includes(search.toLowerCase())) return false;
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (assigneeFilter && t.assigneeId !== assigneeFilter) return false;
      return true;
    });
  }, [tasks, search, priorityFilter, assigneeFilter]);

  const tasksByColumn = useMemo(() => {
    const grouped = { todo: [], inprogress: [], review: [], done: [] };
    filteredTasks
      .slice()
      .sort((a, b) => a.position - b.position)
      .forEach((t) => grouped[t.status]?.push(t));
    return grouped;
  }, [filteredTasks]);

  const isFiltering = !!(search || priorityFilter || assigneeFilter);

  async function handleDragEnd(result) {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    if (isFiltering) return; // reordering while filtered would be ambiguous — disabled below via UI hint too

    // Optimistic local update for snappy drag feel.
    const prevTasks = tasks;
    const moved = tasks.find((t) => t.id === draggableId);
    if (!moved) return;

    const withoutMoved = tasks.filter((t) => t.id !== draggableId);
    const destColumnTasks = withoutMoved
      .filter((t) => t.status === destination.droppableId)
      .sort((a, b) => a.position - b.position);
    destColumnTasks.splice(destination.index, 0, { ...moved, status: destination.droppableId });
    const reindexedDest = destColumnTasks.map((t, idx) => ({ ...t, position: idx }));

    const rest = withoutMoved.filter((t) => t.status !== destination.droppableId);
    setTasks([...rest, ...reindexedDest]);

    try {
      await client.patch(`/tasks/${draggableId}/move`, {
        status: destination.droppableId,
        position: destination.index,
      });
    } catch (err) {
      setTasks(prevTasks); // revert on failure
      setError('Could not save that move — reverted.');
    }
  }

  function openNewTask(columnId) {
    setNewTaskColumn({ projectId, status: columnId });
  }

  function closeTaskModal() {
    setActiveTask(null);
    setNewTaskColumn(null);
  }

  function handleTaskSaved() {
    closeTaskModal();
    loadAll();
  }

  if (loading) {
    return (
      <AppShell crumb="board">
        <div className="board-loading mono">Loading board…</div>
      </AppShell>
    );
  }

  if (error && !project) {
    return (
      <AppShell crumb="board">
        <div className="board-error">
          <p>{error}</p>
          <button className="btn-primary" style={{ width: 'auto' }} onClick={() => navigate('/dashboard')}>
            Back to dashboard
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell crumb={project?.name}>
      <div className="board-wrap">
        <div className="board-head">
          <div>
            <button className="board-back" onClick={() => navigate('/dashboard')}>← All projects</button>
            <h1>{project.name}</h1>
            <p className="board-desc">{project.description || 'No description yet.'}</p>
          </div>
          <div className="board-head-actions">
            <div className="board-avatars">
              {members.slice(0, 5).map((m) => (
                <span key={m.id} className="board-avatar" style={{ background: m.avatarColor }} title={m.name}>
                  {m.name.slice(0, 1).toUpperCase()}
                </span>
              ))}
            </div>
            <button className="btn-secondary" onClick={() => setShowMembers(true)}>Members</button>
          </div>
        </div>

        <div className="board-filters">
          <input
            className="board-search"
            placeholder="Search tickets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
            <option value="">Everyone</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          {isFiltering && (
            <span className="board-filter-note mono">Drag disabled while filtering</span>
          )}
        </div>

        {error && <div className="dash-error">{error}</div>}

        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="board-columns">
            {COLUMNS.map((col) => (
              <Column
                key={col.id}
                id={col.id}
                title={col.title}
                tasks={tasksByColumn[col.id]}
                membersById={membersById}
                onOpenTask={setActiveTask}
                onAddTask={openNewTask}
              />
            ))}
          </div>
        </DragDropContext>
      </div>

      {(activeTask || newTaskColumn) && (
        <TaskModal
          task={activeTask}
          initialStatus={newTaskColumn}
          members={members}
          onClose={closeTaskModal}
          onSaved={handleTaskSaved}
          onDeleted={handleTaskSaved}
        />
      )}

      {showMembers && (
        <MembersModal
          project={project}
          members={members}
          onClose={() => setShowMembers(false)}
          onChanged={() => { loadAll(); }}
        />
      )}
    </AppShell>
  );
}
