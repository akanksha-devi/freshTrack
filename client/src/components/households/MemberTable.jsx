import { label } from '../../utils/constants.js';

export default function MemberTable({ members, myRole, myUserId, busyUserId, onChangeRole, onRemove }) {
  const isOwner = myRole === 'owner';
  return (
    <div className="table-responsive">
      <table className="table table-ft align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">Member</th>
            <th scope="col">Role</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const isMe = m.userId === myUserId;
            return (
              <tr key={m.userId}>
                <td>
                  <div className="fw-semibold">
                    {m.name}
                    {isMe && <span className="text-stone fw-normal"> (you)</span>}
                  </div>
                  <div className="small text-stone">{m.email}</div>
                </td>
                <td>
                  {m.role === 'owner' ? (
                    <span className="stamp stamp-fresh">Owner</span>
                  ) : isOwner ? (
                    <select
                      className="form-select form-select-sm role-select"
                      aria-label={`Role for ${m.name}`}
                      value={m.role}
                      disabled={busyUserId === m.userId}
                      onChange={(e) => onChangeRole(m.userId, e.target.value)}
                    >
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  ) : (
                    label(m.role)
                  )}
                </td>
                <td className="text-end">
                  {isOwner && m.role !== 'owner' && (
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onRemove(m)}>Remove</button>
                  )}
                  {!isOwner && isMe && (
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onRemove(m)}>Leave</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
