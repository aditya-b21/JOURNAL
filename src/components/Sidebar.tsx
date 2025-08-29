
import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  AlertTriangle, 
  Calendar,
  Brain,
  Settings,
  BookOpen,
  Trophy,
  PieChart,
  Building,
  LogOut,
  User
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { ActivePage } from "./TradingDashboard";

interface MenuItem {
  icon: any;
  label: string;
  page: ActivePage;
}

const menuItems: MenuItem[] = [
  { icon: BarChart3, label: "Dashboard", page: 'dashboard' },
  { icon: TrendingUp, label: "Trades", page: 'trades' },
  { icon: Target, label: "Strategies", page: 'strategies' },
  { icon: Building, label: "Brokers", page: 'broker-connections' },
  { icon: AlertTriangle, label: "Rules", page: 'rules' },
  { icon: AlertTriangle, label: "Mistakes", page: 'mistakes' },
  { icon: PieChart, label: "Reports", page: 'reports' },
  { icon: Trophy, label: "Challenge", page: 'challenge' },
  { icon: Calendar, label: "Calendar", page: 'calendar' },
  { icon: Brain, label: "AI Summarizer", page: 'ai-summarizer' },
  { icon: Settings, label: "Tools", page: 'tools' },
  { icon: BookOpen, label: "Tutorials", page: 'tutorials' },
];

interface SidebarProps {
  activePage: ActivePage;
  onPageChange: (page: ActivePage) => void;
}

export const Sidebar = ({ activePage, onPageChange }: SidebarProps) => {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('Signed out successfully');
    } catch (error) {
      toast.error('Failed to sign out');
    }
  };

  return (
    <div className="fixed left-0 top-0 w-64 h-full bg-sidebar-background border-r border-sidebar-border flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-trading-accent rounded-lg flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <span className="text-trading-accent font-bold text-lg">Trade Diary</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-4 flex-1">
        <div className="space-y-2">
          {menuItems.map((item) => (
            <div
              key={item.page}
              className={cn(
                "flex items-center space-x-3 px-3 py-2 rounded-lg cursor-pointer transition-colors",
                activePage === item.page
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
              onClick={() => onPageChange(item.page)}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </div>
          ))}
        </div>
      </nav>

      {/* User section */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center space-x-2 mb-3">
          <User className="w-5 h-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground truncate">
            {user?.email}
          </span>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleSignOut}
          className="w-full"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};
