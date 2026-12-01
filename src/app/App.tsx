import BrandMark from '../components/BrandMark.tsx';
import Dialog from '../components/Dialog.tsx';
import HorseList from '../features/horses/components/HorseList.tsx';
import HorseDetails from '../features/horses/components/HorseDetails.tsx';
import HorseForm from '../features/horses/components/HorseForm.tsx';
import HorseComparison from '../features/horses/components/HorseComparison.tsx';
import { useHorseRegister } from '../features/horses/useHorseRegister.ts';

export default function App() {
  const register = useHorseRegister();
  const { mode, saving, saveError, uncertain, message, compared, compareOpen, closeForm, save } =
    register;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to animal register
      </a>
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark">
            <BrandMark />
          </span>
          <span>
            Stable<span className="brand-divider">/</span>
            <span className="brand-sub">Animal records</span>
          </span>
        </div>
        <span className="header-note">A little clarity for every animal.</span>
      </header>
      <main id="main">
        <div className="page-heading">
          <div>
            <span className="eyebrow">THE REGISTER</span>
            <h1>Horse register</h1>
            <p>View, update and compare your animals.</p>
          </div>
          <button
            className="primary add-button"
            onClick={register.add}
            disabled={!register.canOpenForm}
            aria-haspopup="dialog"
          >
            <span aria-hidden="true">＋</span> Add animal
          </button>
        </div>
        {message && (
          <p className="notice success" role="status">
            {message}
          </p>
        )}
        <div className="workspace">
          <HorseList
            directory={register.directory}
            page={register.page}
            selectedId={register.selectedId}
            compared={register.compared}
            saving={register.saving}
            onSelect={register.choose}
            onPageChange={register.changePage}
            onToggleComparison={register.toggle}
            onCompare={register.openComparison}
            onClearComparison={register.clearComparison}
          />
          <HorseDetails
            hasSelection={register.selectedId !== null}
            details={register.details}
            headingRef={register.heading}
            onEdit={register.edit}
            canEdit={register.canOpenForm}
          />
        </div>
        <footer className="page-footer">
          <span>One record. A clearer picture.</span>
          <span>
            Horse ≥ 400 kg <span aria-hidden="true">·</span> Pony &lt; 400 kg
          </span>
        </footer>
      </main>
      {mode.kind !== 'view' && (
        <Dialog labelledBy="animal-form-title" className="form-dialog" onDismiss={closeForm}>
          <HorseForm
            key={mode.kind === 'edit' ? mode.horse.id : 'new'}
            horse={mode.kind === 'edit' ? mode.horse : undefined}
            saving={saving}
            error={saveError}
            uncertain={uncertain}
            onSave={(draft) => {
              void save(draft);
            }}
            onCancel={closeForm}
            onDirty={register.markDirty}
          />
        </Dialog>
      )}
      {compareOpen && compared.length === 2 && (
        <HorseComparison
          ids={compared as [string, string]}
          horseApi={register.api}
          onClose={register.closeComparison}
        />
      )}
    </>
  );
}
