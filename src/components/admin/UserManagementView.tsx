import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  Shield,
  UserCheck,
  UserX,
  Trash2,
  Filter,
  MoreVertical,
  Edit2,
  CheckCircle2,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { User, UserRole } from '../../types';
import { Avatar } from '../common/Avatar';

export const UserManagementView: React.FC = () => {
  const {
    registeredUsers,
    updateUserStatus,
    updateUserRole,
    deleteUser,
    showConfirmDialog,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const { globalSearch: headerSearch } = useApp();
  useEffect(() => { setSearchQuery(headerSearch); }, [headerSearch]);
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const filteredUsers = useMemo(() => {
    return (registeredUsers || []).filter((u) => {
      if (!u) return false;
      const matchSearch =
        searchQuery.trim() === '' ||
        (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchRole = roleFilter === 'All' || u.role === roleFilter;
      const matchStatus = statusFilter === 'All' || u.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [registeredUsers, searchQuery, roleFilter, statusFilter]);

  const handleToggleSuspend = (user: User) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    const actionLabel = nextStatus === 'suspended' ? 'Suspend' : 'Reactivate';

    showConfirmDialog({
      title: `${actionLabel} User Account`,
      message: `Are you sure you want to ${actionLabel.toLowerCase()} user "${user.name}" (${user.email})?`,
      confirmText: actionLabel,
      isDestructive: nextStatus === 'suspended',
      onConfirm: () => {
        updateUserStatus(user.id, nextStatus);
      },
    });
  };

  const handleDeleteUserPrompt = (user: User) => {
    showConfirmDialog({
      title: 'Permanently Delete User',
      message: `Are you sure you want to delete user "${user.name}"? All associated wardrobe data and listings will be deleted. This cannot be undone.`,
      confirmText: 'Delete User',
      isDestructive: true,
      onConfirm: () => {
        deleteUser(user.id);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-stone-900 font-serif">
              User Account Management
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-900 text-white">
              Administrator Control
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            Manage permissions, roles, verification status, and suspensions across all accounts.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="admin-user-search-input"
              type="text"
              placeholder="Search user name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>

          <div>
            <select
              id="admin-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="All">All User Roles</option>
              <option value="customer">Customer</option>
              <option value="seller">Seller</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          <div>
            <select
              id="admin-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            >
              <option value="All">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 font-serif">
            Registered Users ({(filteredUsers || []).length})
          </h3>
          <span className="text-xs text-stone-600">
            Total registered in database: {(registeredUsers || []).length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-600 font-bold uppercase tracking-wider text-[10px] border-b border-stone-200">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">User Profile</th>
                <th className="py-3.5 px-4">Role Assignment</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4">Joined Date</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  id={`user-row-${user.id}`}
                  className="hover:bg-stone-50/60 transition-colors"
                >
                  {/* User Profile */}
                  <td className="py-4 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <Avatar src={user.avatar} name={user.name} className="w-9 h-9 rounded-full" />
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-900 truncate">
                          {user.name}
                        </div>
                        <div className="text-stone-600 text-[11px] truncate">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Role Assignment Dropdown */}
                  <td className="py-4 px-4">
                    <select
                      id={`user-role-select-${user.id}`}
                      value={user.role}
                      onChange={(e) => updateUserRole(user.id, e.target.value as UserRole)}
                      className="bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-900 font-medium focus:bg-white"
                    >
                      <option value="customer">Customer</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </td>

                  {/* Status Badge */}
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        user.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {user.status === 'active' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3" /> Suspended
                        </>
                      )}
                    </span>
                  </td>

                  {/* Joined Date */}
                  <td className="py-4 px-4 text-stone-600 text-[11px]">
                    {user.createdAt}
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        id={`suspend-user-btn-${user.id}`}
                        onClick={() => handleToggleSuspend(user)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer text-xs ${
                          user.status === 'active'
                            ? 'border-stone-200 text-stone-700 hover:bg-stone-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                        title={user.status === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                      >
                        {user.status === 'active' ? (
                          <UserX className="w-3.5 h-3.5" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        id={`delete-user-btn-${user.id}`}
                        onClick={() => handleDeleteUserPrompt(user)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
