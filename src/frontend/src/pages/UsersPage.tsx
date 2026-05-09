import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useSaveUser, useUsers } from "@/hooks/useBackend";
import { formatDate } from "@/types";
import type { AppUser, UserRole } from "@/types";
import { Principal } from "@icp-sdk/core/principal";
import {
  CheckCircle2,
  Edit2,
  Laptop,
  Loader2,
  MonitorSmartphone,
  Smartphone,
  UserCog,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

// ─── Types & constants ─────────────────────────────────────────────────────────

const ROLE_CONFIG: Record<
  UserRole,
  { label: string; color: string; bg: string; initials: string }
> = {
  Admin: {
    label: "Admin",
    color: "text-red-400",
    bg: "bg-red-500/15",
    initials: "AD",
  },
  Accountant: {
    label: "Accountant",
    color: "text-blue-400",
    bg: "bg-blue-500/15",
    initials: "AC",
  },
  DataEntry: {
    label: "Data Entry",
    color: "text-purple-400",
    bg: "bg-purple-500/15",
    initials: "DE",
  },
  Auditor: {
    label: "Auditor",
    color: "text-orange-400",
    bg: "bg-orange-500/15",
    initials: "AU",
  },
  BranchManager: {
    label: "Branch Manager",
    color: "text-emerald-400",
    bg: "bg-emerald-500/15",
    initials: "BM",
  },
};

const FEATURES = [
  "Dashboard",
  "Vouchers",
  "OCR Scanner",
  "GST",
  "Reports",
  "Users",
  "Tally",
];

const PERMISSIONS: Record<string, Record<UserRole, boolean>> = {
  Dashboard: {
    Admin: true,
    Accountant: true,
    DataEntry: true,
    Auditor: true,
    BranchManager: true,
  },
  Vouchers: {
    Admin: true,
    Accountant: true,
    DataEntry: true,
    Auditor: false,
    BranchManager: true,
  },
  "OCR Scanner": {
    Admin: true,
    Accountant: true,
    DataEntry: true,
    Auditor: false,
    BranchManager: false,
  },
  GST: {
    Admin: true,
    Accountant: true,
    DataEntry: false,
    Auditor: true,
    BranchManager: false,
  },
  Reports: {
    Admin: true,
    Accountant: true,
    DataEntry: false,
    Auditor: true,
    BranchManager: true,
  },
  Users: {
    Admin: true,
    Accountant: false,
    DataEntry: false,
    Auditor: false,
    BranchManager: false,
  },
  Tally: {
    Admin: true,
    Accountant: true,
    DataEntry: false,
    Auditor: false,
    BranchManager: false,
  },
};

const MOCK_LOGINS = [
  {
    user: "Rajesh Sharma",
    date: "09 May 2026, 09:12",
    device: "desktop",
    status: "success",
  },
  {
    user: "Priya Patel",
    date: "09 May 2026, 08:47",
    device: "mobile",
    status: "success",
  },
  {
    user: "Amit Kumar",
    date: "08 May 2026, 17:30",
    device: "tablet",
    status: "success",
  },
  {
    user: "Sunita Mehta",
    date: "08 May 2026, 14:15",
    device: "desktop",
    status: "failed",
  },
  {
    user: "Vikram Singh",
    date: "07 May 2026, 11:02",
    device: "mobile",
    status: "success",
  },
];

const SEED_USERS: AppUser[] = [
  {
    principal: Principal.anonymous(),
    name: "Rajesh Sharma",
    role: "Admin" as UserRole,
    isActive: true,
    email: "rajesh@nextzentally.com",
    addedAt: 1715000000000000000n,
    lastLogin: 1746784320000000000n,
  },
  {
    principal: Principal.anonymous(),
    name: "Priya Patel",
    role: "Accountant" as UserRole,
    isActive: true,
    email: "priya@nextzentally.com",
    addedAt: 1715100000000000000n,
    lastLogin: 1746773620000000000n,
  },
  {
    principal: Principal.anonymous(),
    name: "Amit Kumar",
    role: "DataEntry" as UserRole,
    isActive: true,
    email: "amit@nextzentally.com",
    addedAt: 1715200000000000000n,
    lastLogin: 1746700200000000000n,
  },
  {
    principal: Principal.anonymous(),
    name: "Sunita Mehta",
    role: "Auditor" as UserRole,
    isActive: false,
    email: undefined,
    addedAt: 1715300000000000000n,
    lastLogin: undefined,
  },
  {
    principal: Principal.anonymous(),
    name: "Vikram Singh",
    role: "BranchManager" as UserRole,
    isActive: true,
    email: "vikram@nextzentally.com",
    addedAt: 1715400000000000000n,
    lastLogin: 1746617320000000000n,
  },
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ─── User Card ─────────────────────────────────────────────────────────────────

function UserCard({
  user,
  index,
  onEdit,
}: {
  user: AppUser;
  index: number;
  onEdit: (u: AppUser) => void;
}) {
  const role = ROLE_CONFIG[user.role];
  const initials = getInitials(user.name);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      data-ocid={`users.user.item.${index + 1}`}
      className="glass rounded-2xl p-4 flex items-center gap-4 hover:bg-muted/20 transition-smooth group"
    >
      {/* Avatar */}
      <div
        className={`w-10 h-10 rounded-xl ${role.bg} flex items-center justify-center shrink-0`}
      >
        <span className={`text-xs font-bold ${role.color}`}>{initials}</span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm text-foreground truncate">
            {user.name}
          </span>
          <Badge
            className={`text-[10px] px-2 py-0 rounded-full border-0 ${role.bg} ${role.color}`}
          >
            {role.label}
          </Badge>
          {user.isActive ? (
            <span className="flex items-center gap-1 text-[10px] text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Active
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
              Inactive
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          <span className="text-xs text-muted-foreground truncate">
            {user.email ?? "No email"}
          </span>
          {user.lastLogin && (
            <span className="text-xs text-muted-foreground hidden sm:block">
              Last login: {formatDate(user.lastLogin)}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-smooth">
        <Button
          data-ocid={`users.user.edit_button.${index + 1}`}
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onEdit(user)}
          className="h-8 w-8 p-0 rounded-lg hover:bg-primary/10 hover:text-primary"
          aria-label={`Edit ${user.name}`}
        >
          <Edit2 className="w-3.5 h-3.5" />
        </Button>
        <Button
          data-ocid={`users.user.delete_button.${index + 1}`}
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 rounded-lg hover:bg-red-500/10 hover:text-red-400"
          aria-label={`Deactivate ${user.name}`}
        >
          <XCircle className="w-3.5 h-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}

// ─── User Modal ────────────────────────────────────────────────────────────────

function UserModal({
  open,
  onClose,
  editUser,
}: {
  open: boolean;
  onClose: () => void;
  editUser: AppUser | null;
}) {
  const saveUser = useSaveUser();
  const [form, setForm] = useState({
    name: editUser?.name ?? "",
    principalId: editUser?.principal.toText() ?? "",
    email: editUser?.email ?? "",
    role: (editUser?.role ?? "DataEntry") as UserRole,
    isActive: editUser?.isActive ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let principal: Principal;
      try {
        principal = Principal.fromText(form.principalId.trim());
      } catch {
        toast.error("Invalid Principal ID format");
        return;
      }
      await saveUser.mutateAsync({
        principal,
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim() || null,
      });
      toast.success(
        editUser ? "User updated successfully" : "User added successfully",
      );
      onClose();
    } catch {
      toast.error("Failed to save user");
    }
  };

  const ROLES: UserRole[] = [
    "Admin" as UserRole,
    "Accountant" as UserRole,
    "DataEntry" as UserRole,
    "Auditor" as UserRole,
    "BranchManager" as UserRole,
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        data-ocid="users.user.dialog"
        className="sm:max-w-md glass border-border/50 rounded-2xl"
      >
        <DialogHeader>
          <DialogTitle className="font-display font-bold text-lg text-foreground">
            {editUser ? "Edit User" : "Add New User"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">
              Full Name
            </Label>
            <Input
              data-ocid="users.form.name_input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Rajesh Sharma"
              required
              className="bg-muted/40 border-border/50 rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">
              Principal ID (Internet Identity)
            </Label>
            <Input
              data-ocid="users.form.principal_input"
              value={form.principalId}
              onChange={(e) =>
                setForm((p) => ({ ...p, principalId: e.target.value }))
              }
              placeholder="xxxxx-xxxxx-..."
              required
              className="bg-muted/40 border-border/50 rounded-xl h-11 font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">
              Email (Optional)
            </Label>
            <Input
              data-ocid="users.form.email_input"
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="name@company.com"
              className="bg-muted/40 border-border/50 rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">
              Role
            </Label>
            <Select
              value={form.role}
              onValueChange={(v) =>
                setForm((p) => ({ ...p, role: v as UserRole }))
              }
            >
              <SelectTrigger
                data-ocid="users.form.role_select"
                className="bg-muted/40 border-border/50 rounded-xl h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${ROLE_CONFIG[r].bg}`}
                      />
                      {ROLE_CONFIG[r].label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between glass-light rounded-xl px-4 py-3">
            <Label className="text-sm text-foreground font-medium">
              Active Status
            </Label>
            <Switch
              data-ocid="users.form.active_switch"
              checked={form.isActive}
              onCheckedChange={(v) => setForm((p) => ({ ...p, isActive: v }))}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              data-ocid="users.form.cancel_button"
              type="button"
              variant="outline"
              className="flex-1 rounded-xl"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              data-ocid="users.form.submit_button"
              type="submit"
              disabled={saveUser.isPending}
              className="flex-1 gap-2 rounded-xl shadow-glow-primary"
            >
              {saveUser.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {editUser ? "Update User" : "Add User"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Permissions Matrix ─────────────────────────────────────────────────────────

const ROLES_ORDER: UserRole[] = [
  "Admin" as UserRole,
  "Accountant" as UserRole,
  "DataEntry" as UserRole,
  "Auditor" as UserRole,
  "BranchManager" as UserRole,
];

function PermissionsMatrix() {
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border/50 flex items-center gap-2">
        <UserCog className="w-4 h-4 text-primary" />
        <h3 className="font-display font-semibold text-foreground">
          Role Permissions Matrix
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/30 bg-muted/20">
              <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-36">
                Feature
              </th>
              {ROLES_ORDER.map((r) => (
                <th key={r} className="px-3 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span
                      className={`w-6 h-6 rounded-lg ${ROLE_CONFIG[r].bg} flex items-center justify-center text-[10px] font-bold ${ROLE_CONFIG[r].color}`}
                    >
                      {ROLE_CONFIG[r].initials}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${ROLE_CONFIG[r].color}`}
                    >
                      {ROLE_CONFIG[r].label}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            {FEATURES.map((feature) => (
              <tr key={feature} className="hover:bg-muted/20 transition-smooth">
                <td className="px-5 py-3 text-sm font-medium text-foreground">
                  {feature}
                </td>
                {ROLES_ORDER.map((role) => (
                  <td key={role} className="px-3 py-3 text-center">
                    {PERMISSIONS[feature][role] ? (
                      <div className="flex justify-center">
                        <div className="w-5 h-5 rounded-full bg-emerald-500/15 flex items-center justify-center">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-center">
                        <div className="w-5 h-5 rounded-full bg-muted/40 flex items-center justify-center">
                          <span className="w-2 h-0.5 rounded-full bg-muted-foreground/40" />
                        </div>
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Login Activity ──────────────────────────────────────────────────────────────

const DEVICE_ICONS: Record<string, React.ReactNode> = {
  desktop: <Laptop className="w-3.5 h-3.5" />,
  mobile: <Smartphone className="w-3.5 h-3.5" />,
  tablet: <MonitorSmartphone className="w-3.5 h-3.5" />,
};

function LoginActivity() {
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border/50">
        <h3 className="font-display font-semibold text-foreground">
          Recent Login Activity
        </h3>
      </div>
      <div className="divide-y divide-border/30">
        {MOCK_LOGINS.map((entry, i) => (
          <motion.div
            key={entry.user + entry.date}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            data-ocid={`users.login.item.${i + 1}`}
            className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-smooth"
          >
            <div className="w-7 h-7 rounded-lg bg-muted/60 flex items-center justify-center text-muted-foreground shrink-0">
              {DEVICE_ICONS[entry.device]}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-sm font-medium text-foreground">
                {entry.user}
              </span>
              <p className="text-xs text-muted-foreground">{entry.date}</p>
            </div>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                entry.status === "success"
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {entry.status === "success" ? "Success" : "Failed"}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const { data: backendUsers, isLoading } = useUsers();
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<AppUser | null>(null);

  const users: AppUser[] = backendUsers?.length ? backendUsers : SEED_USERS;

  const openAdd = () => {
    setEditUser(null);
    setModalOpen(true);
  };
  const openEdit = (u: AppUser) => {
    setEditUser(u);
    setModalOpen(true);
  };
  const closeModal = () => setModalOpen(false);

  const byRole = (role: UserRole) =>
    users.filter((u) => u.role === role).length;
  const activeCount = users.filter((u) => u.isActive).length;

  const STAT_CARDS = [
    {
      label: "Total Users",
      value: users.length,
      icon: <Users className="w-4 h-4" />,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Active Users",
      value: activeCount,
      icon: <CheckCircle2 className="w-4 h-4" />,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Admins",
      value: byRole("Admin" as UserRole),
      icon: <UserCog className="w-4 h-4" />,
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
    {
      label: "Accountants",
      value: byRole("Accountant" as UserRole),
      icon: <UserCog className="w-4 h-4" />,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
  ];

  return (
    <div
      className="p-6 lg:p-8 space-y-6 animate-fade-in"
      data-ocid="users.page"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-foreground">
              User Management
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage access and roles for your team
            </p>
          </div>
        </div>
        <Button
          data-ocid="users.add_button"
          type="button"
          onClick={openAdd}
          className="gap-2 rounded-xl shadow-glow-primary"
        >
          <UserPlus className="w-4 h-4" />
          Add User
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((s) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-2xl p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">
                {s.label}
              </span>
              <div
                className={`w-7 h-7 rounded-lg ${s.bg} flex items-center justify-center`}
              >
                <span className={s.color}>{s.icon}</span>
              </div>
            </div>
            <span className={`font-display font-bold text-2xl ${s.color}`}>
              {s.value}
            </span>
          </motion.div>
        ))}
      </div>

      {/* User list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-foreground">
            Team Members
          </h2>
          <Badge variant="secondary" className="text-xs">
            {users.length} total
          </Badge>
        </div>

        {isLoading ? (
          <div className="space-y-3" data-ocid="users.loading_state">
            {["su0", "su1", "su2", "su3"].map((k) => (
              <Skeleton key={k} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div
            className="glass rounded-2xl p-12 text-center"
            data-ocid="users.empty_state"
          >
            <div className="w-16 h-16 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <h3 className="font-display font-semibold text-foreground mb-2">
              No users yet
            </h3>
            <p className="text-muted-foreground text-sm mb-4">
              Add your first team member to get started.
            </p>
            <Button
              type="button"
              onClick={openAdd}
              className="gap-2 rounded-xl"
            >
              <UserPlus className="w-4 h-4" />
              Add First User
            </Button>
          </div>
        ) : (
          <div className="space-y-2" data-ocid="users.list">
            {users.map((u, i) => (
              <UserCard
                key={u.principal.toString()}
                user={u}
                index={i}
                onEdit={openEdit}
              />
            ))}
          </div>
        )}
      </div>

      {/* Two-column layout for permissions + activity */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PermissionsMatrix />
        <LoginActivity />
      </div>

      {/* Modal */}
      <UserModal open={modalOpen} onClose={closeModal} editUser={editUser} />
    </div>
  );
}
