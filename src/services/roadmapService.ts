import type { Project, Task, Tag, TeamMember, ProjectFile, ProjectNote } from '../types/roadmap'

export const DEFAULT_TEAM_MEMBERS: TeamMember[] = [
  { id: 'm1', name: 'Sophie Martin', role: 'Lead Architect & DevOps', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80' },
  { id: 'm2', name: 'Alexandre Roux', role: 'SecOps & Cloud Engineer', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80' },
  { id: 'm3', name: 'Camille Leroy', role: 'Product Manager & Compliance', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80' },
  { id: 'm4', name: 'Thomas Bernard', role: 'Fullstack Dev & DBA', avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80' },
  { id: 'm5', name: 'Élodie Fontaine', role: 'Financial Analyst', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80' }
]

export const DEFAULT_TAGS: Tag[] = [
  { id: 'tag-infra', name: 'Infrastructure', color: 'lavender' },
  { id: 'tag-sec', name: 'Sécurité & IAM', color: 'peach' },
  { id: 'tag-prod', name: 'Production', color: 'mint' },
  { id: 'tag-legal', name: 'Conformité & Légal', color: 'amber' },
  { id: 'tag-data', name: 'Base de données', color: 'sky' }
]

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Déploiement Infrastructure Cloud',
    description: 'Migration des microservices ERP vers Kubernetes multi-régions avec haute disponibilité, sauvegardes immuables et monitoring Datadog.',
    startDate: '01 Nov 2026',
    dueDate: '20 Déc 2026',
    teamMemberIds: ['m1', 'm2', 'm4']
  },
  {
    id: 'proj-2',
    name: 'Audit & Acquisition SCI',
    description: 'Audit financier approfondi, vérification notariale et intégration comptable du patrimoine immobilier de la filiale Rhône-Alpes.',
    startDate: '15 Oct 2026',
    dueDate: '15 Jan 2027',
    teamMemberIds: ['m3', 'm5']
  },
  {
    id: 'proj-3',
    name: 'Migration Facturation Électronique',
    description: 'Mise en conformité légale e-Invoicing 2026/2027, raccordement au portail public de facturation (PPF) et partenaires PDP accrédités.',
    startDate: '05 Nov 2026',
    dueDate: '28 Fév 2027',
    teamMemberIds: ['m1', 'm3', 'm4']
  }
]

export const DEFAULT_TASKS: Task[] = [
  // Proj 1 Tasks
  {
    id: 't-101',
    projectId: 'proj-1',
    title: 'Provisionner cluster EKS multi-AZ',
    description: 'Création des terraform modules pour le cluster EKS, node groups spot et on-demand, et configuration du VPC peering.',
    columnId: 'this_week',
    tagIds: ['tag-infra'],
    dueDate: '25 Nov',
    assigneeIds: ['m1', 'm2'],
    createdAt: '2026-11-18',
    order: 0
  },
  {
    id: 't-102',
    projectId: 'proj-1',
    title: 'Audit des règles IAM et Least Privilege',
    description: 'Revue des rôles AWS IAM, validation du MFA enforced et rotation des secrets via HashiCorp Vault.',
    columnId: 'this_week',
    tagIds: ['tag-sec'],
    dueDate: '27 Nov',
    assigneeIds: ['m2'],
    createdAt: '2026-11-19',
    order: 1
  },
  {
    id: 't-103',
    projectId: 'proj-1',
    title: 'Benchmarking des IOPS PostgreSQL Aurora',
    description: 'Test de montée en charge avec pgbench jusqu à 5000 transactions concurrentes.',
    columnId: 'next_week',
    tagIds: ['tag-data'],
    dueDate: '04 Déc',
    assigneeIds: ['m4'],
    createdAt: '2026-11-20',
    order: 0
  },
  {
    id: 't-104',
    projectId: 'proj-1',
    title: 'Définir politiques de rétention S3 Glacier',
    description: 'Règles de cycle de vie pour les archives comptables chiffrées KMS.',
    columnId: 'unplanned',
    tagIds: ['tag-legal'],
    dueDate: '12 Déc',
    assigneeIds: ['m1'],
    createdAt: '2026-11-21',
    order: 0
  },
  {
    id: 't-105',
    projectId: 'proj-1',
    title: 'Configuration Ingress NGINX & SSL Let s Encrypt',
    description: 'Cert-manager déployé avec auto-renouvellement des certificats wildcard.',
    columnId: 'done',
    tagIds: ['tag-infra', 'tag-prod'],
    dueDate: '15 Nov',
    assigneeIds: ['m1', 'm4'],
    createdAt: '2026-11-12',
    order: 0
  },
  {
    id: 't-106',
    projectId: 'proj-1',
    title: 'Pipeline CI/CD GitLab & tests de non-régression',
    description: 'Build d images Docker optimisées multi-stage et scan Trivy automatisé.',
    columnId: 'done',
    tagIds: ['tag-prod'],
    dueDate: '17 Nov',
    assigneeIds: ['m2', 'm4'],
    createdAt: '2026-11-14',
    order: 1
  },

  // Proj 2 Tasks
  {
    id: 't-201',
    projectId: 'proj-2',
    title: 'Vérification des états hypothécaires',
    description: 'Rapprochement avec le registre foncier et actes notariés originaux.',
    columnId: 'this_week',
    tagIds: ['tag-legal'],
    dueDate: '26 Nov',
    assigneeIds: ['m3'],
    createdAt: '2026-11-15',
    order: 0
  },
  {
    id: 't-202',
    projectId: 'proj-2',
    title: 'Calcul des ratios de valorisation LTV & DCF',
    description: 'Actualisation des flux de trésorerie prévisionnels avec taux d actualisation 2026.',
    columnId: 'next_week',
    tagIds: ['tag-sec'],
    dueDate: '02 Déc',
    assigneeIds: ['m5'],
    createdAt: '2026-11-18',
    order: 0
  },
  {
    id: 't-203',
    projectId: 'proj-2',
    title: 'Rapport préliminaire d audit d acquisition',
    description: 'Synthèse des risques fiscaux et juridiques transmise au directoire.',
    columnId: 'done',
    tagIds: ['tag-legal'],
    dueDate: '10 Nov',
    assigneeIds: ['m3', 'm5'],
    createdAt: '2026-11-05',
    order: 0
  },

  // Proj 3 Tasks
  {
    id: 't-301',
    projectId: 'proj-3',
    title: 'Validation schémas XML Factur-X & UBL',
    description: 'Vérification syntaxique avec le validateur officiel FNFE-MPE.',
    columnId: 'this_week',
    tagIds: ['tag-data', 'tag-legal'],
    dueDate: '29 Nov',
    assigneeIds: ['m4', 'm3'],
    createdAt: '2026-11-19',
    order: 0
  },
  {
    id: 't-302',
    projectId: 'proj-3',
    title: 'Tests sandbox API Chorus Pro / PPF',
    description: 'Émission de flux tests et simulation des statuts de cycle de vie de facture.',
    columnId: 'this_month',
    tagIds: ['tag-prod'],
    dueDate: '15 Déc',
    assigneeIds: ['m1'],
    createdAt: '2026-11-20',
    order: 0
  }
]

export const DEFAULT_FILES: ProjectFile[] = [
  {
    id: 'f-1',
    projectId: 'proj-1',
    name: 'architecture_diagram_v3.pdf',
    size: 2450000,
    extension: 'pdf',
    type: 'pdf',
    uploadedAt: '20 Nov 2026, 14:32',
    uploadedBy: DEFAULT_TEAM_MEMBERS[0]
  },
  {
    id: 'f-2',
    projectId: 'proj-1',
    name: 'eks_sizing_budget_q4.xlsx',
    size: 680000,
    extension: 'xlsx',
    type: 'spreadsheet',
    uploadedAt: '18 Nov 2026, 11:15',
    uploadedBy: DEFAULT_TEAM_MEMBERS[1]
  },
  {
    id: 'f-3',
    projectId: 'proj-1',
    name: 'security_audit_report_signed.pdf',
    size: 4120000,
    extension: 'pdf',
    type: 'pdf',
    uploadedAt: '15 Nov 2026, 09:40',
    uploadedBy: DEFAULT_TEAM_MEMBERS[2]
  },
  {
    id: 'f-4',
    projectId: 'proj-1',
    name: 'cluster_topology_preview.png',
    size: 1850000,
    extension: 'png',
    type: 'image',
    uploadedAt: '12 Nov 2026, 16:05',
    uploadedBy: DEFAULT_TEAM_MEMBERS[3]
  },
  {
    id: 'f-5',
    projectId: 'proj-2',
    name: 'rapport_audit_immobilier.pdf',
    size: 5600000,
    extension: 'pdf',
    type: 'pdf',
    uploadedAt: '10 Nov 2026, 10:20',
    uploadedBy: DEFAULT_TEAM_MEMBERS[4]
  }
]

export const DEFAULT_NOTES: ProjectNote[] = [
  {
    id: 'n-1',
    projectId: 'proj-1',
    title: 'Stratégie de failover et Disaster Recovery (RPO < 5min)',
    content: `## Objectifs de Résilience
- **RPO (Recovery Point Objective)** : < 5 minutes via réplication synchrone Aurora PostgreSQL.
- **RTO (Recovery Time Objective)** : < 15 minutes grâce au redéploiement Helm automatisé.

### Checklist Opérationnelle
- [x] Snapshot quotidien chiffré KMS
- [x] Test de bascule automatique vers région secondaire (eu-west-3 -> eu-central-1)
- [ ] Documentation du plan de reprise d'activité (PRA) validée par la DSI`,
    updatedAt: 'Hier à 17:45',
    tags: ['DevOps', 'Sécurité']
  },
  {
    id: 'n-2',
    projectId: 'proj-1',
    title: 'Recommandations pour la migration des secrets applicatifs',
    content: `### Architecture Vault
Tous les mots de passe et clés API doivent être injectés dynamiquement au démarrage des pods Kubernetes via le Vault Agent Sidecar Injector. Aucun secret ne doit persister dans les manifests GitOps.`,
    updatedAt: '19 Nov 2026',
    tags: ['IAM', 'Bonnes pratiques']
  }
]

const STORAGE_KEYS = {
  PROJECTS: 'erp_roadmap_projects_v1',
  TASKS: 'erp_roadmap_tasks_v1',
  TAGS: 'erp_roadmap_tags_v1',
  FILES: 'erp_roadmap_files_v1',
  NOTES: 'erp_roadmap_notes_v1',
  MEMBERS: 'erp_roadmap_members_v1',
  ACTIVE_PROJECT: 'erp_roadmap_active_project_id_v1'
}

/**
 * Storage & Sync Service (Isolated service ready for Nextcloud Deck & WebDAV APIs)
 */
export const RoadmapService = {
  getProjects(): Project[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS)
    return raw ? JSON.parse(raw) : DEFAULT_PROJECTS
  },
  saveProjects(projects: Project[]) {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects))
  },

  getTasks(): Task[] {
    const raw = localStorage.getItem(STORAGE_KEYS.TASKS)
    return raw ? JSON.parse(raw) : DEFAULT_TASKS
  },
  saveTasks(tasks: Task[]) {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks))
  },

  getTags(): Tag[] {
    const raw = localStorage.getItem(STORAGE_KEYS.TAGS)
    return raw ? JSON.parse(raw) : DEFAULT_TAGS
  },
  saveTags(tags: Tag[]) {
    localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags))
  },

  getFiles(): ProjectFile[] {
    const raw = localStorage.getItem(STORAGE_KEYS.FILES)
    return raw ? JSON.parse(raw) : DEFAULT_FILES
  },
  saveFiles(files: ProjectFile[]) {
    localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(files))
  },

  getNotes(): ProjectNote[] {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTES)
    return raw ? JSON.parse(raw) : DEFAULT_NOTES
  },
  saveNotes(notes: ProjectNote[]) {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes))
  },

  getTeamMembers(): TeamMember[] {
    const raw = localStorage.getItem(STORAGE_KEYS.MEMBERS)
    return raw ? JSON.parse(raw) : DEFAULT_TEAM_MEMBERS
  },
  saveTeamMembers(members: TeamMember[]) {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members))
  },

  getActiveProjectId(): string {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_PROJECT) || DEFAULT_PROJECTS[0].id
  },
  saveActiveProjectId(id: string) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_PROJECT, id)
  },

  /**
   * Stub for Nextcloud Deck integration:
   * Synchronizes task board state with a Nextcloud Deck instance
   */
  async syncTasksWithNextcloudDeck(projectId: string, tasks: Task[]): Promise<boolean> {
    console.info(`[RoadmapService] Syncing ${tasks.length} tasks with Nextcloud Deck board for project: ${projectId}`)
    return new Promise((resolve) => setTimeout(() => resolve(true), 400))
  },

  /**
   * Stub for Nextcloud WebDAV file upload integration
   */
  async uploadProjectFileToWebDAV(projectId: string, file: File): Promise<ProjectFile> {
    console.info(`[RoadmapService] Uploading file "${file.name}" to WebDAV folder for project: ${projectId}`)
    return new Promise((resolve) => {
      setTimeout(() => {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'other'
        let fileType: ProjectFile['type'] = 'other'
        if (['pdf'].includes(ext)) fileType = 'pdf'
        else if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) fileType = 'image'
        else if (['xlsx', 'xls', 'csv'].includes(ext)) fileType = 'spreadsheet'
        else if (['doc', 'docx', 'txt', 'md'].includes(ext)) fileType = 'document'
        else if (['zip', 'tar', 'gz', 'rar'].includes(ext)) fileType = 'archive'

        const newFile: ProjectFile = {
          id: 'file-' + Date.now(),
          projectId,
          name: file.name,
          size: file.size,
          extension: ext,
          type: fileType,
          uploadedAt: 'À l instant',
          uploadedBy: DEFAULT_TEAM_MEMBERS[0]
        }
        resolve(newFile)
      }, 700)
    })
  }
}
