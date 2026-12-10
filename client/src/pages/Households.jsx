import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import useHousehold from '../hooks/useHousehold.js';
import * as householdService from '../services/householdService.js';
import { getErrorMessage } from '../services/api.js';
import HouseholdList from '../components/households/HouseholdList.jsx';
import MemberTable from '../components/households/MemberTable.jsx';
import InviteForm from '../components/households/InviteForm.jsx';
import PendingInvites from '../components/households/PendingInvites.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { label } from '../utils/constants.js';

export default function Households() {
  const { user } = useAuth();
  const { households, activeId, setActive, refresh, loading: listLoading } = useHousehold();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('h') || households[0]?.id || null;

  const detail = useFetch(() => (selectedId ? householdService.get(selectedId) : Promise.resolve(null)), [selectedId]);
  const isOwner = detail.data?.myRole === 'owner';
  const invites = useFetch(
    () => (selectedId && isOwner ? householdService.invitations(selectedId) : Promise.resolve([])),
    [selectedId, isOwner]
  );

  const [createName, setCreateName] = useState('');
  const [joinText, setJoinText] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [confirm, setConfirm] = useState(null); // { member, leaving }
  const [busy, setBusy] = useState(false);
  const [busyUserId, setBusyUserId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const select = (id) => setParams({ h: id });
  const reloadAll = () => { detail.reload(); invites.reload(); return refresh(); };

  // Runs an action, shows success or error, and always clears the busy state.
  const run = async (action, successMessage) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const out = await action();
      if (successMessage) setNotice(successMessage);
      return { ok: true, out };
    } catch (err) {
      setError(getErrorMessage(err));
      return { ok: false };
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (createName.trim().length < 2) return setError('Household name must be at least 2 characters');
    const { ok, out } = await run(() => householdService.create(createName.trim()), 'Household created.');
    if (ok) {
      setCreateName('');
      await refresh();
      select(out.id);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const token = joinText.trim().split('/').pop(); // accepts a full link or just the code
    if (token.length < 20) return setError('Paste the full invitation link you were sent');
    const { ok, out } = await run(() => householdService.accept(token), null);
    if (ok) {
      setJoinText('');
      await refresh();
      setActive(out.id);
      select(out.id);
      setNotice(`You joined ${out.name} as ${out.role}. It is now your active pantry.`);
    }
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (newName.trim().length < 2) return setError('Household name must be at least 2 characters');
    const { ok } = await run(() => householdService.rename(selectedId, newName.trim()), 'Household renamed.');
    if (ok) {
      setRenaming(false);
      await reloadAll();
    }
  };

  const handleChangeRole = async (userId, role) => {
    setBusyUserId(userId);
    const { ok } = await run(() => householdService.changeRole(selectedId, userId, role), 'Role updated.');
    setBusyUserId(null);
    await reloadAll();
    return ok;
  };

  const handleConfirm = async () => {
    const { member, leaving } = confirm;
    const { ok } = await run(() => householdService.removeMember(selectedId, member.userId), leaving ? 'You left the household.' : `${member.name} was removed.`);
    setConfirm(null);
    if (!ok) return;
    if (leaving) {
      if (activeId === selectedId) setActive(null);
      await refresh();
      setParams({});
    } else {
      await reloadAll();
    }
  };

  const handleInvite = async (payload) => {
    const result = await householdService.invite(selectedId, payload);
    invites.reload();
    return result;
  };

  const handleRevoke = async (inv) => {
    const { ok } = await run(() => householdService.revokeInvitation(selectedId, inv.id), 'Invitation revoked.');
    if (ok) invites.reload();
  };

  const h = detail.data;

  return (
    <>
      <h1 className="page-title">Households</h1>
      <p className="text-stone" style={{ maxWidth: '44rem' }}>
        Share one pantry with roommates or family. Owners manage people. Members can add, edit and use items. Viewers can only look.
      </p>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      <div className="row g-3">
        <div className="col-lg-4">
          <section className="panel mb-3">
            <div className="panel-head"><h2 className="h5 mb-0">Your households</h2></div>
            {listLoading && households.length === 0 ? (
              <LoadingSpinner />
            ) : households.length === 0 ? (
              <p className="text-stone p-3 mb-0">You are not in a household yet. Create one, or join with an invitation link.</p>
            ) : (
              <HouseholdList households={households} selectedId={selectedId} activeId={activeId} onSelect={select} />
            )}
          </section>

          <section className="panel p-3 mb-3">
            <h2 className="h6">Create a household</h2>
            <form onSubmit={handleCreate} noValidate className="d-flex gap-2">
              <label htmlFor="create-name" className="visually-hidden">Household name</label>
              <input id="create-name" className="form-control" placeholder="For example, Flat 12" value={createName} onChange={(e) => setCreateName(e.target.value)} maxLength={60} />
              <button type="submit" className="btn btn-primary" disabled={busy}>Create</button>
            </form>
          </section>

          <section className="panel p-3">
            <h2 className="h6">Join with an invitation</h2>
            <form onSubmit={handleJoin} noValidate className="d-flex gap-2">
              <label htmlFor="join-link" className="visually-hidden">Invitation link</label>
              <input id="join-link" className="form-control" placeholder="Paste the invitation link" value={joinText} onChange={(e) => setJoinText(e.target.value)} />
              <button type="submit" className="btn btn-outline-primary" disabled={busy}>Join</button>
            </form>
            <p className="small text-stone mt-2 mb-0">You must be logged in with the email address that was invited.</p>
          </section>
        </div>

        <div className="col-lg-8">
          {!selectedId && (
            <section className="panel p-4 text-center text-stone">Select a household to see its members.</section>
          )}
          {selectedId && detail.loading && !h && <LoadingSpinner />}
          {selectedId && <ErrorMessage message={detail.error} onRetry={detail.reload} />}

          {h && (
            <section className="panel">
              <div className="panel-head flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <h2 className="h4 mb-0">{h.name}</h2>
                  <span className="stamp stamp-unknown">{label(h.myRole)}</span>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  {activeId === h.id ? (
                    <Link to="/app/pantry" className="btn btn-sm btn-primary">Open this pantry</Link>
                  ) : (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => setActive(h.id)}>Use this pantry</button>
                  )}
                  {isOwner && !renaming && (
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setNewName(h.name); setRenaming(true); }}>Rename</button>
                  )}
                </div>
              </div>

              {renaming && (
                <form onSubmit={handleRename} noValidate className="d-flex gap-2 p-3 border-bottom">
                  <label htmlFor="rename" className="visually-hidden">New household name</label>
                  <input id="rename" className="form-control" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} autoFocus />
                  <button type="submit" className="btn btn-primary" disabled={busy}>Save</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setRenaming(false)}>Cancel</button>
                </form>
              )}

              <MemberTable
                members={h.members}
                myRole={h.myRole}
                myUserId={user.id}
                busyUserId={busyUserId}
                onChangeRole={handleChangeRole}
                onRemove={(member) => setConfirm({ member, leaving: member.userId === user.id })}
              />

              {isOwner && (
                <div className="p-3 border-top">
                  <h3 className="h6">Invite someone</h3>
                  <InviteForm onInvite={handleInvite} />
                  <h3 className="h6 mt-4">Pending invitations</h3>
                  {invites.loading && !invites.data ? (
                    <LoadingSpinner />
                  ) : (
                    <PendingInvites invitations={invites.data || []} busy={busy} onRevoke={handleRevoke} />
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        show={Boolean(confirm)}
        danger
        busy={busy}
        title={confirm?.leaving ? `Leave ${h?.name ?? 'this household'}?` : `Remove ${confirm?.member.name ?? 'this member'}?`}
        message={confirm?.leaving
          ? 'You will lose access to its shared pantry. Items already added stay with the household.'
          : 'They will lose access to this pantry immediately. Items they added stay with the household.'}
        confirmLabel={confirm?.leaving ? 'Leave household' : 'Remove member'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
