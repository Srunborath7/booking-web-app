'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { authApi, type AuthAccount } from '@/services/auth';
import { customerApi, type Customer } from '@/services/customer';
import { ApiError } from '@/types/api.types';

type ActiveFilter = 'all' | 'active' | 'inactive';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [accounts, setAccounts] = useState<AuthAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [nationality, setNationality] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [isAccount, setIsAccount] = useState(false);
  const [authAccountId, setAuthAccountId] = useState<number | null>(null);
  const [accountSearch, setAccountSearch] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [data, accountList] = await Promise.all([
        customerApi.list({ limit: 100 }),
        authApi.listAccounts({ limit: 100 }).catch(() => [] as AuthAccount[]),
      ]);
      setCustomers(data);
      setAccounts(accountList);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load customers.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      customerApi.list({ limit: 100 }),
      authApi.listAccounts({ limit: 100 }).catch(() => [] as AuthAccount[]),
    ])
      .then(([data, accountList]) => {
        if (!active) return;
        setCustomers(data);
        setAccounts(accountList);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load customers.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (activeFilter === 'active' && !c.is_active) return false;
      if (activeFilter === 'inactive' && c.is_active) return false;
      if (!q) return true;
      const fullName = `${c.first_name} ${c.last_name}`.toLowerCase();
      return (
        fullName.includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.city?.toLowerCase().includes(q) ?? false) ||
        (c.id_number?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [customers, activeFilter, searchQuery]);

  const selectedAccount = useMemo(() => {
    if (!authAccountId) return null;
    return (
      accounts.find((acc) => acc.id === authAccountId) ??
      (editingCustomer?.auth_account?.id === authAccountId
        ? editingCustomer.auth_account
        : null)
    );
  }, [accounts, authAccountId, editingCustomer]);

  const matchingAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    const list = !q
      ? accounts
      : accounts.filter(
          (acc) =>
            acc.username.toLowerCase().includes(q) ||
            acc.email.toLowerCase().includes(q) ||
            String(acc.id).includes(q)
        );
    return list.slice(0, 6);
  }, [accounts, accountSearch]);

  function openCreateForm() {
    setEditingCustomer(null);
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setCity('');
    setCountry('');
    setDateOfBirth('');
    setNationality('');
    setIdNumber('');
    setIsAccount(false);
    setAuthAccountId(null);
    setAccountSearch('');
    setIsActive(true);
    setShowForm(true);
  }

  function openEditForm(c: Customer) {
    setEditingCustomer(c);
    setFirstName(c.first_name);
    setLastName(c.last_name);
    setEmail(c.email);
    setPhone(c.phone);
    setAddress(c.address ?? '');
    setCity(c.city ?? '');
    setCountry(c.country ?? '');
    setDateOfBirth(c.date_of_birth ?? '');
    setNationality(c.nationality ?? '');
    setIdNumber(c.id_number ?? '');
    setIsAccount(c.is_account);
    setAuthAccountId(c.auth_account_id ?? null);
    setAccountSearch('');
    setIsActive(c.is_active);
    setShowForm(true);
  }

  function handleSelectAccount(acc: AuthAccount) {
    setAuthAccountId(acc.id);
    if (!email.trim()) {
      setEmail(acc.email);
    }
    setAccountSearch('');
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim()
    ) {
      setError('First name, last name, email, and phone are required.');
      return;
    }

    if (isAccount && !authAccountId) {
      setError(
        'Please search and select a portal account to link, or uncheck "Has portal account".'
      );
      return;
    }

    const payload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim() || null,
      city: city.trim() || null,
      country: country.trim() || null,
      date_of_birth: dateOfBirth || null,
      nationality: nationality.trim() || null,
      id_number: idNumber.trim() || null,
      is_account: isAccount,
      auth_account_id: isAccount ? authAccountId : null,
      is_active: isActive,
    };

    setIsSaving(true);
    try {
      if (editingCustomer) {
        const updated = await customerApi.update(editingCustomer.uuid, payload);
        setCustomers((prev) =>
          prev.map((item) => (item.uuid === updated.uuid ? updated : item))
        );
      } else {
        const created = await customerApi.create(payload);
        setCustomers((prev) => [created, ...prev]);
      }
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save customer information.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleActive(c: Customer) {
    setError(null);
    try {
      const updated = await customerApi.update(c.uuid, {
        is_active: !c.is_active,
      });
      setCustomers((prev) =>
        prev.map((item) => (item.uuid === updated.uuid ? updated : item))
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update customer status.'
      );
    }
  }

  async function handleDelete(c: Customer) {
    setError(null);
    try {
      await customerApi.remove(c.uuid);
      setCustomers((prev) => prev.filter((item) => item.uuid !== c.uuid));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete customer.'
      );
    }
  }

  return (
    <AdminShell
      title="Customers"
      subtitle="Store and manage guest profiles, contact details, and identification."
    >
      {() => (
        <div className="space-y-6">
          {/* Header Actions & Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'active', 'inactive'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setActiveFilter(status)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium capitalize transition-colors ${
                    activeFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              ))}

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, phone, ID..."
                className="w-full sm:w-64 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadCustomers()}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800"
              >
                + Add Customer
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {/* Create / Edit Customer Form */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">
                {editingCustomer
                  ? `Edit ${editingCustomer.first_name} ${editingCustomer.last_name}`
                  : 'Store Customer Information'}
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Sophia"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Chen"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sophia@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Phone *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+855 12 345 678"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Nationality
                  </label>
                  <input
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="Cambodian"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    ID / Passport Number
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder="N12345678"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Phnom Penh"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Country
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Cambodia"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-medium text-slate-700">
                    Address
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Active customer
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={isAccount}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsAccount(checked);
                      if (!checked) {
                        setAuthAccountId(null);
                        setAccountSearch('');
                      }
                    }}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Has portal account
                </label>
              </div>

              {isAccount && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        Link Portal Account (auth_account_id)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Search by username, email, or account ID to link this customer.
                      </p>
                    </div>
                    {authAccountId && (
                      <button
                        type="button"
                        onClick={() => setAuthAccountId(null)}
                        className="text-xs font-medium text-rose-600 hover:underline"
                      >
                        Unlink account
                      </button>
                    )}
                  </div>

                  {authAccountId && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                      <span>
                        Linked:{' '}
                        <strong>
                          {selectedAccount
                            ? `${selectedAccount.username} (${selectedAccount.email})`
                            : `Account #${authAccountId}`}
                        </strong>{' '}
                        · ID #{authAccountId}
                      </span>
                      {selectedAccount && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium capitalize text-emerald-800">
                          {selectedAccount.role}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <input
                      type="search"
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      placeholder="Search account by username, email, or ID..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />

                    {matchingAccounts.length > 0 ? (
                      <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                        {matchingAccounts.map((acc) => {
                          const isSelected = authAccountId === acc.id;
                          return (
                            <button
                              key={acc.uuid}
                              type="button"
                              onClick={() => handleSelectAccount(acc)}
                              className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors ${
                                isSelected
                                  ? 'bg-slate-900 text-white'
                                  : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold">
                                  {acc.username}{' '}
                                  <span
                                    className={
                                      isSelected
                                        ? 'font-normal text-slate-300'
                                        : 'font-normal text-slate-400'
                                    }
                                  >
                                    #{acc.id}
                                  </span>
                                </p>
                                <p
                                  className={`truncate ${
                                    isSelected
                                      ? 'text-slate-200'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {acc.email}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                                  isSelected
                                    ? 'bg-white/15 text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {acc.role}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        No matching accounts found.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          )}

          {/* Customer List */}
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading customers...
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No customers found. Click &ldquo;+ Add Customer&rdquo; to store a
              customer profile.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Customer</th>
                      <th className="px-6 py-3.5">Contact</th>
                      <th className="px-6 py-3.5">Location</th>
                      <th className="px-6 py-3.5">ID / Nationality</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCustomers.map((c) => (
                      <tr
                        key={c.uuid}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-900">
                            {c.first_name} {c.last_name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {c.date_of_birth || 'DOB not set'}
                          </p>
                          {c.is_account && c.auth_account_id && (
                            <span className="mt-1 inline-flex rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 border border-sky-200">
                              {c.auth_account
                                ? `@${c.auth_account.username} (#${c.auth_account_id})`
                                : `Account #${c.auth_account_id}`}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-slate-700">{c.email}</p>
                          <p className="text-xs text-slate-500">{c.phone}</p>
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {[c.city, c.country].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-mono text-xs text-slate-700">
                            {c.id_number || '—'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {c.nationality || '—'}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(c)}
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              c.is_active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {c.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditForm(c)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(c)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="divide-y divide-slate-100 md:hidden">
                {filteredCustomers.map((c) => (
                  <div key={c.uuid} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {c.first_name} {c.last_name}
                        </p>
                        <p className="text-xs text-slate-500">{c.email}</p>
                        <p className="text-xs text-slate-500">{c.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(c)}
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          c.is_active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {[c.city, c.country].filter(Boolean).join(', ') ||
                          'No location'}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(c)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(c)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-medium text-rose-700"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
