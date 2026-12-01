import clsx from 'clsx';
import ui from '../styles/primitives.module.css';
import styles from './App.module.css';
import BrandMark from '../components/BrandMark/BrandMark.tsx';
import Dialog from '../components/Dialog/Dialog.tsx';
import HorseList from '../features/horses/ui/HorseList/HorseList.tsx';
import HorseDetails from '../features/horses/ui/HorseDetails/HorseDetails.tsx';
import HorseForm from '../features/horses/ui/HorseForm/HorseForm.tsx';
import HorseComparison from '../features/horses/ui/HorseComparison/HorseComparison.tsx';
import { useHorseRegister } from '../features/horses/hooks/useHorseRegister.ts';

export default function App() {
  const register = useHorseRegister();
  const { mode, saving, saveError, uncertain, message, compared, compareOpen, closeForm, save } =
    register;
  return (
    <>
      <a className={styles.skipLink} href="#main">
        Skip to animal register
      </a>
      <header className={styles.siteHeader}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>
            <BrandMark />
          </span>
          <span>
            Stable<span className={styles.brandDivider}>/</span>
            <span className={styles.brandSub}>Animal records</span>
          </span>
        </div>
        <span className={styles.headerNote}>A little clarity for every animal.</span>
      </header>
      <main id="main" className={styles.main}>
        <div className={styles.pageHeading}>
          <div>
            <span className={clsx(ui.eyebrow, styles.eyebrow)}>THE REGISTER</span>
            <h1>Horse register</h1>
            <p>View, update and compare your animals.</p>
          </div>
          <button
            className={clsx(ui.primary, styles.addButton)}
            onClick={register.add}
            disabled={!register.canOpenForm}
            aria-haspopup="dialog"
          >
            <span aria-hidden="true">＋</span> Add animal
          </button>
        </div>
        {message && (
          <p className={clsx(ui.notice, ui.success)} role="status">
            {message}
          </p>
        )}
        <div className={styles.workspace} data-testid="register-workspace">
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
        <footer className={styles.pageFooter}>
          <span>One record. A clearer picture.</span>
          <span>
            Horse ≥ 400 kg <span aria-hidden="true">·</span> Pony &lt; 400 kg
          </span>
        </footer>
      </main>
      {mode.kind !== 'view' && (
        <Dialog labelledBy="animal-form-title" onDismiss={closeForm}>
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
