import type { BoardPayload, BoardSummary } from '../types/api';
import { BoardForm } from './BoardForm';
import { Modal } from './Modal';

interface BoardFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  board?: Pick<BoardSummary, 'title' | 'description'> | null;
  onClose: () => void;
  onSubmit: (payload: BoardPayload) => Promise<void>;
}

export function BoardFormModal({
  isOpen,
  mode,
  board,
  onClose,
  onSubmit,
}: BoardFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Create a new board' : 'Edit board'}
      description={
        mode === 'create'
          ? 'Give your collection a title and optional description to start pinning artworks.'
          : 'Update your board title and description.'
      }
    >
      <BoardForm
        initialValues={
          mode === 'edit' && board
            ? { title: board.title, description: board.description }
            : undefined
        }
        submitLabel={mode === 'create' ? 'Create board' : 'Save changes'}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Modal>
  );
}
