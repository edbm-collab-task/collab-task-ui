import { useEffect, useState } from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";

import Spinner from "@/components/common/Spinner";
import { dashboardService } from "@/services/dashboard/dashboard.service";
import { projectService } from "@/services/project/project.service";
import { StatsNotAvailableError } from "@/services/dashboard/errors";
import type { DashboardData, DashboardPeriodParams } from "@/types/dashboard";
import usePermissions from "@/hooks/usePermissions";
import { PERM } from "@/constants/permissions";
import { useDashboardPeriod } from "@/hooks/useDashboardPeriod";
import type { ProjectRes } from "@/types/project";
import type { TaskRes } from "@/types/task";
import { taskService } from "@/services/task/task.service";
import { getOverdueTasks, isCompletedTask } from "@/utils/overdueTasks";
import type { DashboardRecentProject } from "@/types/dashboard";

import DashboardHeader from "./dashboard/DashboardHeader";
import DashboardStatsCards from "./dashboard/DashboardStatsCards";
import ActivityEvolutionChart from "./dashboard/ActivityEvolutionChart";
import TaskDistribution from "./dashboard/TaskDistribution";
import RecentActivity from "./dashboard/RecentActivity";
import RecentProjects from "./dashboard/RecentProjects";
import OverdueTasksModal from "./dashboard/OverdueTasksModal";

export default function Dashboard() {

    const { hasPermission } = usePermissions();
    const canView = hasPermission(PERM.VIEW_REPORTS);

    const { period, setPeriod, startDate, setStartDate, endDate, setEndDate, shouldFetch, periodParams } = useDashboardPeriod();
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [statsUnavailable, setStatsUnavailable] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    // Project filter
    const [projects, setProjects] = useState<ProjectRes[]>([]);
    const [projectsLoaded, setProjectsLoaded] = useState(false);
    const [dashboardTasks, setDashboardTasks] = useState<TaskRes[] | null>(null);
    const [selectedProjectId, setSelectedProjectId] = useState<number | "all">("all");
    const [showProjectDropdown, setShowProjectDropdown] = useState(false);

    // Overdue tasks modal
    const [showOverdueModal, setShowOverdueModal] = useState(false);

    // Load project and task data used by the dashboard project list.
    useEffect(() => {
        if (!canView) return;

        let cancelled = false;
        const loadDashboardData = async () => {
            const [projectResult, taskResult] = await Promise.allSettled([
                projectService.getAllIncludingArchived(),
                taskService.getAll(),
            ]);

            if (cancelled) return;

            if (projectResult.status === "fulfilled") {
                setProjects(projectResult.value);
                setProjectsLoaded(true);
            } else {
                console.error("Impossible de charger les projets du tableau de bord.", projectResult.reason);
            }

            if (taskResult.status === "fulfilled") {
                setDashboardTasks(taskResult.value);
            } else {
                console.error("Impossible de charger les tâches du tableau de bord.", taskResult.reason);
            }
        };

        void loadDashboardData();

        return () => {
            cancelled = true;
        };
    }, [canView]);

    useEffect(() => {
        let cancelled = false;

        if (!canView) return;

        if (!shouldFetch) {
            setRefreshing(false);
            return;
        }

        setRefreshing(true);
        setError(null);

        const params: DashboardPeriodParams = {
            ...periodParams,
            ...(selectedProjectId !== "all" ? { projectId: selectedProjectId as number } : {}),
        };

        dashboardService.get(params)
            .then(result => {
                if (cancelled) return;
                setData(result);
                setStatsUnavailable(false);
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                if (err instanceof StatsNotAvailableError) {
                    setStatsUnavailable(true);
                    setData(null);
                } else {
                    setError("Impossible de charger les données du tableau de bord.");
                }
            })
            .finally(() => {
                if (!cancelled) { setLoading(false); setRefreshing(false); }
            });

        return () => { cancelled = true; };
    }, [canView, shouldFetch, periodParams, selectedProjectId, reloadKey]);

    const empty = statsUnavailable || !data;
    const visibleProjects = projects.filter(project =>
        selectedProjectId === "all"
            ? project.isActive
            : project.projectId === selectedProjectId
    );
    const visibleProjectIds = new Set(visibleProjects.map(project => project.projectId));
    const visibleTasks = dashboardTasks?.filter(task => visibleProjectIds.has(task.projectId)) ?? [];
    const recentProjects: DashboardRecentProject[] = visibleProjects
        .map(project => {
            const projectTasks = visibleTasks.filter(task => task.projectId === project.projectId);
            const completedTasks = projectTasks.filter(isCompletedTask).length;

            return {
                projectId: project.projectId,
                title: project.title,
                ownerName: project.ownerName,
                progress: projectTasks.length === 0 ? 0 : Math.round((completedTasks / projectTasks.length) * 100),
            };
        })
        .slice(0, 5);
    const overdueTasks = dashboardTasks
        ? getOverdueTasks(visibleTasks)
        : null;
    const overdueCount = overdueTasks?.length ?? data?.stats?.overdueTasks ?? 0;
    const completedTaskCount = visibleTasks.filter(isCompletedTask).length;
    const cardStats = data
        ? {
            ...data.stats,
            ...(projectsLoaded ? { projects: visibleProjects.length } : {}),
            overdueTasks: overdueCount,
        }
        : projectsLoaded
          ? {
              projects: visibleProjects.length,
              tasks: visibleTasks.length,
              completedTasks: completedTaskCount,
              overdueTasks: overdueCount,
              totalUsers: 0,
              totalContributors: 0,
          }
          : null;

    if (!canView) {
        return (
            <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white shadow-sm">
                <ShieldAlert size={32} className="text-gray-400" />
                <p className="text-sm font-medium text-gray-600">Accès refusé</p>
                <p className="text-xs text-gray-400">Vous n'avez pas la permission d'accéder au tableau de bord.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Spinner size={28} />
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-6">
                <DashboardHeader
                    period={period}
                    onPeriodChange={setPeriod}
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    projects={projects}
                    selectedProjectId={selectedProjectId}
                    onProjectChange={setSelectedProjectId}
                    showProjectDropdown={showProjectDropdown}
                    setShowProjectDropdown={setShowProjectDropdown}
                    overdueCount={overdueTasks?.length ?? 0}
                    onOverdueClick={() => setShowOverdueModal(true)}
                />
                <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <AlertTriangle size={24} className="text-red-400" />
                    <p className="text-sm text-gray-500">{error}</p>
                    <button
                        onClick={() => { setError(null); setLoading(true); setReloadKey(k => k + 1); }}
                        className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
                    >
                        Réessayer
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`space-y-6 w-full max-w-full overflow-hidden box-border transition-opacity duration-150 ${refreshing ? "opacity-50" : ""}`}>

            <DashboardHeader
                period={period}
                onPeriodChange={setPeriod}
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                projects={projects}
                selectedProjectId={selectedProjectId}
                onProjectChange={setSelectedProjectId}
                showProjectDropdown={showProjectDropdown}
                setShowProjectDropdown={setShowProjectDropdown}
                overdueCount={overdueCount}
                onOverdueClick={() => setShowOverdueModal(true)}
            />


            <DashboardStatsCards 
                stats={cardStats}
                evolution={empty ? null : data.evolution}
                overdueCount={overdueCount}
                onOverdueClick={() => setShowOverdueModal(true)} />

            <ActivityEvolutionChart
                evolution={empty ? null : data.evolution}
            />

            <div className="grid gap-6 lg:grid-cols-2 w-full max-w-full overflow-hidden box-border">
                <TaskDistribution
                    distribution={empty ? null : data.distribution}
                />
                <RecentActivity
                    activities={empty ? null : data.recentActivity}
                />
            </div>

            <RecentProjects
                projects={projectsLoaded ? recentProjects : empty ? null : data.recentProjects}
            />

            {showOverdueModal && (
                <OverdueTasksModal
                    projectId={selectedProjectId === "all" ? undefined : selectedProjectId}
                    tasks={overdueTasks ?? undefined}
                    onClose={() => setShowOverdueModal(false)}
                />
            )}
        </div>
    );
}