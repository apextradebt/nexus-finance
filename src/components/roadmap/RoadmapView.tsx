import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRoadmap } from '../../context/RoadmapContext'
import { ProjectControlBar } from './ProjectControlBar'
import { ProjectContextBanner } from './ProjectContextBanner'
import { TaskRoadmapView } from './TaskRoadmapView'
import { FilesView } from './FilesView'
import { NotesView } from './NotesView'
import { TaskDrawer } from './TaskDrawer'
import { NewTaskModal } from './modal/NewTaskModal'
import { NewProjectModal } from './modal/NewProjectModal'
import { MemberManageModal } from './modal/MemberManageModal'

interface RoadmapViewProps {
  theme?: 'light' | 'dark'
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ theme = 'light' }) => {
  const {
    activeTab,
    editingTask,
    setEditingTask,
    updateTask,
    deleteTask,
    tags,
    createTag,
    teamMembers
  } = useRoadmap()

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-hidden space-y-4">
      {/* 1. Project Control Bar (Tabs + Project selector + Context +) */}
      <ProjectControlBar theme={theme} />

      {/* 2. Project Context Banner (Editable description + Team stack + Metrics) */}
      <ProjectContextBanner theme={theme} />

      {/* 3. Central Views Area (Roadmap / Files / Notes) */}
      <div className="flex-1 flex min-h-0 overflow-hidden pt-1">
        <AnimatePresence mode="wait">
          {activeTab === 'roadmap' && (
            <motion.div
              key="roadmap-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <TaskRoadmapView theme={theme} />
            </motion.div>
          )}

          {activeTab === 'files' && (
            <motion.div
              key="files-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <FilesView theme={theme} />
            </motion.div>
          )}

          {activeTab === 'notes' && (
            <motion.div
              key="notes-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <NotesView theme={theme} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 4. Slide-over Task Edit Drawer */}
      <TaskDrawer
        task={editingTask}
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        onSave={updateTask}
        onDelete={deleteTask}
        availableTags={tags}
        onCreateTag={createTag}
        teamMembers={teamMembers}
        theme={theme}
      />

      {/* 5. Modals */}
      <NewTaskModal theme={theme} />
      <NewProjectModal theme={theme} />
      <MemberManageModal theme={theme} />
    </div>
  )
}
