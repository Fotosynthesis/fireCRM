"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  MessageCircle,
  Users,
  BarChart3,
  Plus,
  Sparkles,
  Edit2,
  FileText,
  Save,
  Calendar,
  ChevronDown,
  ChevronUp,
  Share2,
  Copy,
  Check,
  UserPlus,
  User,
} from "lucide-react"

interface SurveyData {
  id: string
  staffName: string
  clientName: string
  interests: string
  sessionNumber?: number // Added session number field
  timestamp: Date
  generalNotes?: string
  importantNotes?: string
  meetingDate?: string // Added meeting date field
  createdBy?: string // Track who created the record
  members?: Member[] // Track members with access
}

import { getDatabase, ref, onValue } from "firebase/database";


// pages/index.js or components/SomeClientComponent.js
import { app, db, auth, collection, setDoc, doc, addDoc, getAnalytics } from '../../firebaseConfig'; // Adjust path as needed
// ... use db and auth here

import {child, get } from "firebase/database";
 import {getDoc } from "firebase/firestore";
 import {getDocs } from "firebase/firestore";

interface Member {
  id: string
  name: string
  email: string
  role: "View only" | "can Edit" | "Admin"
  addedBy: string
  addedAt: Date
}

interface ChatMessage {
  id: string
  type: "user" | "assistant"
  content: string
  timestamp: Date
}

type Props = { searchParams?: { u?: string } };

export default function CRMDashboard({ searchParams }: Props) {

  
  const username = searchParams?.u ?? "Guest";
  
  const [surveyData, setSurveyData] = useState<SurveyData[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Survey form state
  const [staffName, setStaffName] = useState("")
  const [clientName, setClientName] = useState("")
  const [interests, setInterests] = useState("")

  const [recordType, setRecordType] = useState<"new" | "existing">("new")
  const [sessionNumber, setSessionNumber] = useState<number>(1)
  const [selectedExistingClient, setSelectedExistingClient] = useState("")

  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [aiSummary, setAiSummary] = useState("")
  const [isProcessingFile, setIsProcessingFile] = useState(false)

  const [generalNotes, setGeneralNotes] = useState("")
  const [importantNotes, setImportantNotes] = useState("")
  const [autoSaveStatus, setAutoSaveStatus] = useState<"saved" | "saving" | "">("")

  const [meetingDate, setMeetingDate] = useState(() => {
    const now = new Date()
    const singaporeTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Singapore" }))
    return singaporeTime.toISOString().split("T")[0]
  })

  const [showImportantDescription, setShowImportantDescription] = useState(false)

  const [editingRecord, setEditingRecord] = useState<SurveyData | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [selectedClientForAnalysis, setSelectedClientForAnalysis] = useState("All Clients")

  const [editSessionNumber, setEditSessionNumber] = useState<number>(1)
  const [availableSessionsForEdit, setAvailableSessionsForEdit] = useState<number[]>([])

  const [editStaffName, setEditStaffName] = useState("")
  const [editClientName, setEditClientName] = useState("")
  const [editInterests, setEditInterests] = useState("")
  const [editGeneralNotes, setEditGeneralNotes] = useState("")
  const [editImportantNotes, setEditImportantNotes] = useState("")
  const [editMeetingDate, setEditMeetingDate] = useState("")

  const [canEditBDM, setCanEditBDM] = useState(false)

  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [shareRecord, setShareRecord] = useState<SurveyData | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)

  const [memberDialogOpen, setMemberDialogOpen] = useState(false)
  const [selectedRecordForMembers, setSelectedRecordForMembers] = useState<SurveyData | null>(null)
  const [newMemberName, setNewMemberName] = useState("")
  const [newMemberEmail, setNewMemberEmail] = useState("")
  const [newMemberRole, setNewMemberRole] = useState<"View only" | "can Edit" | "Admin">("View only")

  const currentUser = { id: "user-1", name: "XY", email: "xy@company.com" }

  useEffect(() => {


    if (!username) return;

    let cancelled = false;
    (async () => {
      const data = await retrieveUserSurveyData(username);
      if (!cancelled) setSurveyData(data);
    })();

    return () => { cancelled = true; };





    if (generalNotes || importantNotes) {
      setAutoSaveStatus("saving")
      const timer = setTimeout(() => {
        console.log("[v0] Auto-saving meeting notes:", { generalNotes, importantNotes })
        setAutoSaveStatus("saved")
        setTimeout(() => setAutoSaveStatus(""), 2000)
      }, 1000)

      return () => clearTimeout(timer)
    }



  }, [generalNotes, importantNotes])




  const getNextSessionNumber = (clientName: string) => {
    const clientSessions = surveyData
      .filter((record) => record.clientName === clientName && record.sessionNumber)  // ignore sessionNumber 
      .map((record) => record.sessionNumber!)

    return clientSessions.length > 0 ? Math.max(...clientSessions) + 1 : 1
  }

  const getBDMFromSession1 = (clientName: string) => {
    const session1Record = surveyData.find((record) => record.clientName === clientName && record.sessionNumber === 1)
    return session1Record?.staffName || ""
  }







  const handleExistingClientChange = (client: string) => {
    setSelectedExistingClient(client)
    setClientName(client)
    setSessionNumber(getNextSessionNumber(client))
    const defaultBDM = getBDMFromSession1(client)
    setStaffName(defaultBDM)
    setCanEditBDM(false)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const allowedTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
        "audio/mpeg",
        "audio/mp3",
      ]

      if (allowedTypes.includes(file.type)) {
        setUploadedFile(file)
        setAiSummary("") // Clear previous summary
      } else {
        alert("Please upload a .pdf, .docx, or .mp3 file")
        e.target.value = ""
      }
    }
  }






  const handleAISummarize = async () => {
    if (!uploadedFile) return

    setIsProcessingFile(true)

    setTimeout(() => {
      const fileType = uploadedFile.type
      let mockSummary = ""

      if (fileType.includes("pdf") || fileType.includes("word")) {
        mockSummary = `Document Summary: This ${uploadedFile.name} contains key client information and discussion points. Main topics include project requirements, budget considerations, and timeline expectations. The document highlights client preferences for digital solutions and emphasizes the importance of regular communication throughout the engagement process.`
      } else if (fileType.includes("audio")) {
        mockSummary = `Audio Transcription Summary: The ${uploadedFile.name} recording captures a client meeting discussion. Key points include client's business objectives, current challenges, and desired outcomes. The conversation reveals strong interest in innovative solutions and willingness to invest in long-term partnerships.`
      }

      setAiSummary(mockSummary)
      setIsProcessingFile(false)
    }, 2000)
  }






      
async function addCustomerToFirestore() {
    console.log('ayyy, you just pressed the button, ayy imao even')

     await setDoc(doc(db, username, clientName), { // collection: cities, document: LA 
    // all the fields are here   
    interests: interests,  
    generalNotes: generalNotes,
    importantNotes: importantNotes,
    staffName: staffName
  });
}



async function retrieveUserData()  {
  // read and print data in ONE document
 // const docSnap = await getDoc(doc(db, username, "test"));
 // console.log("Document data:", docSnap.data());

  // read and print all data in a Collection
  const querySnapshot = await getDocs(collection(db, username));
  querySnapshot.forEach((doc) => {
  console.log(doc.id, '=>' ,doc.data());
    });

}

 async function retrieveUserSurveyData(username: string): Promise<SurveyData[]> {
  if (!username) return [];

  try {
    const colRef = collection(db, username);           // collection is the username
    const snap = await getDocs(colRef);

    const records: SurveyData[] = snap.docs.map((d) => {
      const data = d.data() as any;

      return {
        id: d.id,                                       // doc id = client name in your setup
        staffName: username,
        clientName: d.id,
        interests: data?.interests ?? "",
        generalNotes: data?.generalNotes ?? "",
        importantNotes: data?.importantNotes ?? "",
        meetingDate: data?.meetingDate ?? undefined,
        sessionNumber: data?.sessionNumber ?? 1,
        timestamp: data?.timestamp?.toDate?.() ?? new Date(), // convert Firestore Timestamp if present
        createdBy: data?.createdBy,
        members: data?.members ?? [],
      };
    });

    return records;
  } catch (err) {
    console.error("retrieveUserSurveyData failed:", err);
    return [];
  }
}



  const handleSurveySubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!staffName || !clientName || !interests) return

    const newEntry: SurveyData = {
      id: Date.now().toString(),
      staffName,
      clientName,
      interests,
      sessionNumber: recordType === "new" ? 1 : sessionNumber,
      timestamp: new Date(),
      generalNotes,
      importantNotes,
      meetingDate, // Added meeting date to new entry
      createdBy: currentUser.id, // Track who created the record
      members: [], // Initialize empty members array
    }

    setSurveyData((prev) => [...prev, newEntry])

    // Reset form
    setStaffName("")
    setClientName("")
    setInterests("")
    setSessionNumber(1)
    setSelectedExistingClient("")
    setUploadedFile(null)
    setAiSummary("")
    setGeneralNotes("")
    setImportantNotes("")
    const now = new Date()
    const singaporeTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Singapore" }))
    setMeetingDate(singaporeTime.toISOString().split("T")[0])
    setCanEditBDM(false) // Reset BDM editability


    addCustomerToFirestore()

  }







  const handleEditRecord = (record: SurveyData) => {
    setEditingRecord(record)
    setEditStaffName(record.staffName)
    setEditClientName(record.clientName)
    setEditInterests(record.interests)
    setEditGeneralNotes(record.generalNotes || "")
    setEditImportantNotes(record.importantNotes || "")
    setEditMeetingDate(record.meetingDate || "")

    const clientSessions = surveyData
      .filter((r) => r.clientName === record.clientName && r.sessionNumber)
      .map((r) => r.sessionNumber!)
      .filter((session, index, arr) => arr.indexOf(session) === index)
      .sort((a, b) => a - b)

    setAvailableSessionsForEdit(clientSessions)
    setEditSessionNumber(record.sessionNumber || 1)
    setEditDialogOpen(true)
  }













  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRecord || !editStaffName || !editClientName || !editInterests) return

    setSurveyData((prev) =>
      prev.map((record) =>
        record.clientName === editClientName && record.sessionNumber === editSessionNumber
          ? {
              ...record,
              staffName: editStaffName,
              clientName: editClientName,
              interests: editInterests,
              sessionNumber: editSessionNumber,
              generalNotes: editGeneralNotes,
              importantNotes: editImportantNotes,
              meetingDate: editMeetingDate,
            }
          : record,
      ),
    )

    setEditDialogOpen(false)
    setEditingRecord(null)
  }

  const handleShareRecord = (record: SurveyData) => {
    setShareRecord(record)
    setShareDialogOpen(true)
    setCopySuccess(false)
  }





  
  const generateExportText = (record: SurveyData) => {
  const formatDate = (dateString: string) => {
    if (!dateString) return "Not specified";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  };

  return `CLIENT ENGAGEMENT RECORD - EXPORT

Client Name/Organisation: ${record.clientName}
Session Number: ${record.sessionNumber || 1}
BDM In-charge: ${record.staffName}
Meeting Date: ${formatDate(record.meetingDate || "")}
Record Created: ${record.timestamp.toLocaleDateString("en-GB")}

CLIENT INTERESTS:
${record.interests}

MEETING NOTES:

General Details:
${record.generalNotes || "No general notes recorded"}

Important Details:
${record.importantNotes || "No important details recorded"}

---
Generated from Client Engagement Database
Export Date: ${new Date().toLocaleDateString("en-GB")} ${new Date().toLocaleTimeString("en-GB")}`;
};

// ---------- Excel-friendly (TSV) ----------
const sanitizeCell = (v: unknown) =>
  String(v ?? "")
    .replace(/\r?\n/g, " ")  // flatten newlines so Excel doesn't split rows
    .replace(/\t/g, " ")     // remove tabs so they don't create extra columns
    .trim();

const formatDateGB = (d?: string | Date) => {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GB");
};

const generateExportTSV = (record: SurveyData) => {
  const header = [
    "Client Name/Organisation",
    "Session Number",
    "BDM In-charge",
    "Meeting Date",
    "Record Created",
    "Client Interests",
    "General Details",
    "Important Details",
  ].join("\t");

  const row = [
    sanitizeCell(record.clientName),
    String(record.sessionNumber ?? 1),
    sanitizeCell(record.staffName),
    sanitizeCell(formatDateGB(record.meetingDate)),
    sanitizeCell(formatDateGB(record.timestamp)),
    sanitizeCell(record.interests ?? ""),
    sanitizeCell(record.generalNotes ?? ""),
    sanitizeCell(record.importantNotes ?? ""),
  ].join("\t");

  return `${header}\n${row}`;
};





  const handleCopyToClipboard = async () => {
    if (!shareRecord) return

    try {
      await navigator.clipboard.writeText(generateExportText(shareRecord))
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (err) {
      console.error("Failed to copy text: ", err)
    }
  }

  const handleAddMember = (record: SurveyData) => {
    setSelectedRecordForMembers(record)
    setMemberDialogOpen(true)
    setNewMemberName("")
    setNewMemberEmail("")
    setNewMemberRole("View only")
  }







  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRecordForMembers || !newMemberName || !newMemberEmail) return

    const newMember: Member = {
      id: Date.now().toString(),
      name: newMemberName,
      email: newMemberEmail,
      role: newMemberRole,
      addedBy: currentUser.id,
      addedAt: new Date(),
    }

    setSurveyData((prev) =>
      prev.map((record) =>
        record.id === selectedRecordForMembers.id
          ? {
              ...record,
              members: [...(record.members || []), newMember],
            }
          : record,
      ),
    )

    setMemberDialogOpen(false)
    setSelectedRecordForMembers(null)
  }

  const canUserManageMembers = (record: SurveyData) => {
    return record.createdBy === currentUser.id
  }












const handleChatPrompt = async (prompt: string, source?: string) => {
  setIsLoading(true);

  // add the user's message to your chat UI
  const userMessage: ChatMessage = {
    id: Date.now().toString(),
    type: "user",
    //content: prompt,
    content: source,
    timestamp: new Date(),
  };
  setChatMessages((prev) => [...prev, userMessage]);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: "You are a CRM assistant." },
          { role: "user", content: prompt },
        ],
      }),
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Chat request failed");

    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      type: "assistant",
      content: json.reply ?? "No reply",
      timestamp: new Date(),
    };
    setChatMessages((prev) => [...prev, assistantMessage]);
  } catch (e: any) {
    console.error(e);
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      type: "assistant",
      content: `Error: ${e.message}`,
      timestamp: new Date(),
    };
    setChatMessages((prev) => [...prev, assistantMessage]);
  } finally {
    setIsLoading(false);
  }
};






// utils/buildPrompt.ts
type BuildOpts = {
  client: string;                         // "All Clients" or a specific clientName
  surveyData: SurveyData[];
  maxChars?: number;                      // safety: cap the size to avoid token overflows
};

const clean = (s: string | undefined | null) =>
  (s ?? "").replace(/\s+/g, " ").trim();

function buildPromptForCRM({ client, surveyData, maxChars = 8000 }: BuildOpts) {
  const records =
    client && client !== "All Clients"
      ? surveyData.filter(r => r.clientName === client)
      : surveyData;

  // Sort newest first (if you store real timestamps, adapt this accordingly)
  const sorted = [...records].sort((a, b) =>
    (b.timestamp?.valueOf?.() ?? 0) - (a.timestamp?.valueOf?.() ?? 0)
  );

  // Limit how many we include to keep prompt small (tune as needed)
  const take = sorted.slice(0, 25);

  const lines: string[] = [];
  lines.push(`# CONTEXT`);
  lines.push(`Company: CBRE`);
  lines.push(`Audience: CRM Manager`);
  lines.push(`Analysis Scope: ${client === "All Clients" ? "All clients" : `Client = ${client}`}`);
  lines.push("");

  lines.push(`# RECORDS (latest first)`);
  for (const r of take) {
    lines.push([
      `- Client: ${clean(r.clientName)}`,
      `Session: ${r.sessionNumber ?? 1}`,
      `Staff: ${clean(r.staffName)}`,
      `Date: ${clean(r.meetingDate) || r.timestamp?.toLocaleDateString?.("en-GB") || ""}`,
      `Interests: ${clean(r.interests)}`,
      `General: ${clean(r.generalNotes)}`,
      `Important: ${clean(r.importantNotes)}`
    ].join(" | "));
  }

  let body = lines.join("\n");

  // Truncate defensively
  if (body.length > maxChars) {
    body = body.slice(0, maxChars) + "\n... [TRUNCATED]";
  }

  const instructions = `
# INSTRUCTIONS
You are a CRM insights assistant. Read the records and produce:
1) Executive Summary (3–5 bullets)
2) Key Interests (top themes, deduplicated)
3) Risks / Concerns (if any)
4) Recommended Next Actions (concrete, prioritized)
5) Opportunity Signals (upsell/cross-sell)
6) Timeline/Follow-ups (if dates are present)

Constraints:
- Be concise and actionable.
- If scope is a single client, tailor to that one; if "All clients", aggregate themes and outliers.
- Use markdown bullets. Avoid repeating the raw notes verbatim; synthesize.
`;

  // Final prompt text
  const prompt =
`${instructions}

${body}
`;

  return prompt;
}









function buildPromptForCRM2({ client, surveyData, maxChars = 8000 }: BuildOpts) {
  const records =
    client && client !== "All Clients"
      ? surveyData.filter(r => r.clientName === client)
      : surveyData;

  // Sort newest first (if you store real timestamps, adapt this accordingly)
  const sorted = [...records].sort((a, b) =>
    (b.timestamp?.valueOf?.() ?? 0) - (a.timestamp?.valueOf?.() ?? 0)
  );

  // Limit how many we include to keep prompt small (tune as needed)
  const take = sorted.slice(0, 25);

  const lines: string[] = [];
  lines.push(`# CONTEXT`);
  lines.push(`Company: CBRE`);
  lines.push(`Audience: CRM Manager`);
  lines.push(`Analysis Scope: ${client === "All Clients" ? "All clients" : `Client = ${client}`}`);
  lines.push("");

  lines.push(`# RECORDS (latest first)`);
  for (const r of take) {
    lines.push([
      `- Client: ${clean(r.clientName)}`,
      `Session: ${r.sessionNumber ?? 1}`,
      `Staff: ${clean(r.staffName)}`,
      `Date: ${clean(r.meetingDate) || r.timestamp?.toLocaleDateString?.("en-GB") || ""}`,
      `Interests: ${clean(r.interests)}`,
      `General: ${clean(r.generalNotes)}`,
      `Important: ${clean(r.importantNotes)}`
    ].join(" | "));
  }

  let body = lines.join("\n");

  // Truncate defensively
  if (body.length > maxChars) {
    body = body.slice(0, maxChars) + "\n... [TRUNCATED]";
  }

  const instructions = `
# INSTRUCTIONS
You are a CRM insights assistant. Read the records and produce:
A good summary of client trends, general info about the company, and its growth.

Constraints:
- Be concise and actionable.
- If scope is a single client, tailor to that one; if "All clients", aggregate themes and outliers.
- Use markdown bullets. Avoid repeating the raw notes verbatim; synthesize.
`;

  // Final prompt text
  const prompt =
`${instructions}

${body}
`;

  return prompt;
}







function buildPromptForCRM3({ client, surveyData, maxChars = 8000 }: BuildOpts) {
  const records =
    client && client !== "All Clients"
      ? surveyData.filter(r => r.clientName === client)
      : surveyData;

  // Sort newest first (if you store real timestamps, adapt this accordingly)
  const sorted = [...records].sort((a, b) =>
    (b.timestamp?.valueOf?.() ?? 0) - (a.timestamp?.valueOf?.() ?? 0)
  );

  // Limit how many we include to keep prompt small (tune as needed)
  const take = sorted.slice(0, 25);

  const lines: string[] = [];
  lines.push(`# CONTEXT`);
  lines.push(`Company: CBRE`);
  lines.push(`Audience: CRM Manager`);
  lines.push(`Analysis Scope: ${client === "All Clients" ? "All clients" : `Client = ${client}`}`);
  lines.push("");

  lines.push(`# RECORDS (latest first)`);
  for (const r of take) {
    lines.push([
      `- Client: ${clean(r.clientName)}`,
      `Session: ${r.sessionNumber ?? 1}`,
      `Staff: ${clean(r.staffName)}`,
      `Date: ${clean(r.meetingDate) || r.timestamp?.toLocaleDateString?.("en-GB") || ""}`,
      `Interests: ${clean(r.interests)}`,
      `General: ${clean(r.generalNotes)}`,
      `Important: ${clean(r.importantNotes)}`
    ].join(" | "));
  }

  let body = lines.join("\n");

  // Truncate defensively
  if (body.length > maxChars) {
    body = body.slice(0, maxChars) + "\n... [TRUNCATED]";
  }

  const instructions = `
# INSTRUCTIONS
You are a CRM insights assistant. Read the records and produce:
Provide a summary of what you think are the clients topics of interests. 

Constraints:
- Be concise and actionable.
- If scope is a single client, tailor to that one; if "All clients", aggregate themes and outliers.
- Use markdown bullets. Avoid repeating the raw notes verbatim; synthesize.
`;

  // Final prompt text
  const prompt =
`${instructions}

${body}
`;

  return prompt;
}

















  const uniqueClients = Array.from(new Set(surveyData.map((d) => d.clientName)))

  const groupedSurveyData = surveyData.reduce(
    (acc, survey) => {
      const clientName = survey.clientName
      if (!acc[clientName]) {
        acc[clientName] = []
      }
      acc[clientName].push(survey)
      return acc
    },
    {} as Record<string, SurveyData[]>,
  )

  const sortedGroupedData = Object.entries(groupedSurveyData)
    .map(([clientName, records]) => ({
      clientName,
      records: records.sort((a, b) => (a.sessionNumber || 1) - (b.sessionNumber || 1)),
      firstRecordDate: records.reduce(
        (earliest, record) => {
          const recordDate = new Date(record.meetingDate || record.timestamp)
          return recordDate < earliest ? recordDate : earliest
        },
        new Date(records[0]?.meetingDate || records[0]?.timestamp),
      ),
    }))
    .sort((a, b) => b.firstRecordDate.getTime() - a.firstRecordDate.getTime())
    .slice(0, 5) // Show last 5 client groups













































































  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-semibold text-slate-900">CBRE - Client Engagement Database</h1>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="bg-blue-50 text-blue-700">
                {surveyData.length} Clients
              </Badge>
              <div className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">{currentUser.name}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Survey Form Section */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="w-5 h-5 text-blue-600" />
                  Client Engagement
                </CardTitle>
                <CardDescription>
                  Collect client information and interests for better relationship management
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSurveySubmit} className="space-y-4">
                  <div className="space-y-3">
                    <Label>Record Type</Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={recordType === "new" ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setRecordType("new")
                          setClientName("")
                          setSelectedExistingClient("")
                          setSessionNumber(1)
                          setStaffName("")
                          setCanEditBDM(false)
                        }}
                        className="flex-1"
                      >
                        New Client
                      </Button>
                      <Button
                        type="button"
                        variant={recordType === "existing" ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setRecordType("existing")
                          setClientName("")
                          setSelectedExistingClient("")
                          setStaffName("")
                          setCanEditBDM(false)
                        }}
                        className="flex-1"
                      >
                        Existing Client
                      </Button>
                    </div>
                  </div>

                  {recordType === "existing" && (
                    <div className="space-y-2">
                      <Label htmlFor="existing-client">Client Name/Organisation</Label>
                      <Select value={selectedExistingClient} onValueChange={handleExistingClientChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select existing client" />
                        </SelectTrigger>
                        <SelectContent>
                          {uniqueClients.map((client) => (
                            <SelectItem key={client} value={client}>
                              {client}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {recordType === "existing" && selectedExistingClient && (
                    <div className="space-y-2">
                      <Label htmlFor="session-number">Session #</Label>
                      <Input
                        id="session-number"
                        type="number"
                        min="1"
                        value={sessionNumber}
                        onChange={(e) => setSessionNumber(Number.parseInt(e.target.value) || 1)}
                        placeholder="Session number"
                        required
                      />
                      <p className="text-xs text-slate-500">
                        Entry for session: {getNextSessionNumber(selectedExistingClient)}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="staff-name">BDM In-charge</Label>
                      {recordType === "existing" && selectedExistingClient && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCanEditBDM(!canEditBDM)}
                          className="h-6 px-2 text-xs text-slate-500 hover:text-slate-700"
                        >
                          <Edit2 className="w-3 h-3 mr-1" />
                          {canEditBDM ? "Cancel" : "Edit"}
                        </Button>
                      )}
                    </div>
                    <Input
                      id="staff-name"
                      value={staffName}
                      onChange={(e) => setStaffName(e.target.value)}
                      placeholder="Enter staff name"
                      required
                      disabled={recordType === "existing" && selectedExistingClient && !canEditBDM}
                    />
                    {recordType === "existing" && selectedExistingClient && !canEditBDM && (
                      <p className="text-xs text-slate-500">Default from Session 1. Click Edit to change.</p>
                    )}
                  </div>

                  {recordType === "new" && (
                    <div className="space-y-2">
                      <Label htmlFor="client-name">Client Name/Organisation</Label>
                      <Input
                        id="client-name"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Enter client name"
                        required
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="meeting-date" className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Date
                    </Label>
                    <Input
                      id="meeting-date"
                      type="date"
                      value={meetingDate}
                      onChange={(e) => setMeetingDate(e.target.value)}
                      required
                      className="w-full"
                    />
                    <p className="text-xs text-slate-500">Format: DD/MM/YYYY (Default: Singapore time)</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium text-slate-700">Meeting Notes</h3>
                      {autoSaveStatus && (
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <Save className="w-3 h-3" />
                          {autoSaveStatus === "saving" ? "Saving..." : "Auto-saved"}
                        </div>
                      )}
                    </div>

                    <Tabs defaultValue="general" className="w-full">
                    

                      <TabsContent value="general" className="space-y-2">
                        <Label htmlFor="general-notes">General Details</Label>
                        <Textarea
                          id="general-notes"
                          value={generalNotes}
                          onChange={(e) => setGeneralNotes(e.target.value)}
                          placeholder="Enter general meeting notes, discussion points, and observations..."
                          rows={4}
                          className="resize-none"
                        />
                      </TabsContent>



         <TabsContent value="general" className="space-y-2">
                        <Label htmlFor="general-notes">Important Details</Label>
                        <Textarea
                          id="general-notes"
                          value={importantNotes}
                          onChange={(e) => setImportantNotes(e.target.value)}
                          placeholder="Enter important details... "
                          rows={4}
                          className="resize-none"
                        />
                      </TabsContent>






                    </Tabs>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="interests">Client Interests</Label>
                    <Textarea
                      id="interests"
                      value={interests}
                      onChange={(e) => setInterests(e.target.value)}
                      placeholder="Describe client interests, preferences, and needs..."
                      rows={3}
                      required
                    />
                  </div>





{/*
                  <div className="space-y-3 p-4 bg-slate-50 rounded-lg border">
                    <Label className="text-sm font-medium text-slate-700">AI Summary</Label>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Input
                          type="file"
                          accept=".pdf,.docx,.doc,.mp3"
                          onChange={handleFileUpload}
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleAISummarize}
                          disabled={!uploadedFile || isProcessingFile}
                          className="whitespace-nowrap bg-transparent"
                        >
                          {isProcessingFile ? (
                            <>
                              <div className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-2" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3 mr-1" />
                              Summarise with AI
                            </>
                          )}
                        </Button>
                      </div>  

                      {uploadedFile && (
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <FileText className="w-4 h-4" />
                          <span>{uploadedFile.name}</span>
                          <Badge variant="secondary" className="text-xs">
                            {uploadedFile.type.includes("pdf")
                              ? "PDF"
                              : uploadedFile.type.includes("word")
                                ? "DOCX"
                                : "MP3"}
                          </Badge>
                        </div>
                      )}

                      {aiSummary && (
                        <div className="p-3 bg-white rounded border">
                          <p className="text-sm text-slate-700">{aiSummary}</p>
                        </div>
                      )}

                      <p className="text-xs text-slate-500">
                        Upload documents (.pdf, .docx) or audio files (.mp3) for AI-powered summarization
                      </p>
                    </div>
                  </div>



*/}

                  <Button type="submit" className="w-full">
                    <Plus className="w-4 h-4 mr-2" />
                    {recordType === "new" ? "Create New Record" : `Create New Record`}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-green-600" />
                  Engagement Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                {surveyData.length === 0 ? (
                  <p className="text-slate-500 text-center py-4">No record created yet</p>
                ) : (
                  <div className="space-y-4 max-h-64 overflow-y-auto">
                    {sortedGroupedData.map(({ clientName, records, firstRecordDate }) => (
                      <div
                        key={clientName}
                        className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors border"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-medium text-slate-900">{clientName}</h4>
                            <Badge variant="outline" className="text-xs bg-slate-100 text-slate-600">
                              {firstRecordDate.toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              })}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1 flex-wrap">
                            {records.map((record) => (
                              <Badge
                                key={record.id}
                                variant="secondary"
                                className="text-xs bg-blue-50 text-blue-700 cursor-pointer hover:bg-blue-100"
                                onClick={() => handleEditRecord(record)}
                              >
                                S{record.sessionNumber || 1}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {records.slice(-2).map((record) => (
                            <div key={record.id} className="border-l-2 border-blue-200 pl-3">
                              <div className="flex justify-between items-start mb-1">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">
                                    {record.staffName}
                                  </Badge>
                                  <span className="text-xs text-slate-500">Session {record.sessionNumber || 1}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  {canUserManageMembers(record) && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleAddMember(record)}
                                      className="h-6 w-6 p-0 hover:bg-slate-200"
                                      title="Add Member"
                                    >
                                      <UserPlus className="w-3 h-3" />
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleShareRecord(record)}
                                    className="h-6 w-6 p-0 hover:bg-slate-200"
                                  >
                                    <Share2 className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditRecord(record)}
                                    className="h-6 w-6 p-0 hover:bg-slate-200"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                              <p className="text-sm text-slate-600 line-clamp-2">{record.interests}</p>
                              {(record.generalNotes || record.importantNotes) && (
                                <div className="mt-2 pt-2 border-t border-slate-200">
                                  {record.generalNotes && (
                                    <div className="mb-1">
                                      <span className="text-xs font-medium text-slate-500">General: </span>
                                      <span className="text-xs text-slate-600 line-clamp-1">{record.generalNotes}</span>
                                    </div>
                                  )}
                                  {record.importantNotes && (
                                    <div>
                                      <span className="text-xs font-medium text-red-600">Important: </span>
                                      <span className="text-xs text-slate-600 line-clamp-1">
                                        {record.importantNotes}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                              {record.members && record.members.length > 0 && (
                                <div className="mt-2 pt-2 border-t border-slate-200">
                                  <div className="flex items-center gap-1">
                                    <User className="w-3 h-3 text-slate-400" />
                                    <span className="text-xs text-slate-500">
                                      {record.members.length} member{record.members.length !== 1 ? "s" : ""} added
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                          {records.length > 2 && (
                            <p className="text-xs text-slate-500 pl-3">
                              +{records.length - 2} more session{records.length - 2 !== 1 ? "s" : ""}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>




          {/* AI Chatbot Section */}
          <div className="space-y-6">
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-purple-600" />
                  AI Insights Assistant
                </CardTitle>
                <CardDescription>Get AI-powered insights from your survey data</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 mb-6">
                  <h4 className="text-sm font-medium text-slate-700">Analysis Scope</h4>
                  <Select value={selectedClientForAnalysis} onValueChange={setSelectedClientForAnalysis}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select client for analysis (or leave blank for all)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All Clients">All Clients</SelectItem>
                      {uniqueClients.map((client) => (
                        <SelectItem key={client} value={client}>
                          {client}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Quick Action Buttons */}
                <div className="space-y-3 mb-6">
                  <h4 className="text-sm font-medium text-slate-700">Quick Insights</h4>
                  <div className="flex flex-wrap gap-2">
               <Button
  variant="outline"
  size="sm"
  onClick={() => {
    const prompt = buildPromptForCRM({
      client: selectedClientForAnalysis,    // "All Clients" or a specific name
      surveyData
    });
    handleChatPrompt(prompt, "Summarise Insights");
  }}
>
  Summarise Insights
</Button>
                  <Button
  variant="outline"
  size="sm"
  onClick={() => {
    const prompt = buildPromptForCRM2({
      client: selectedClientForAnalysis,    // "All Clients" or a specific name
      surveyData
    });
    handleChatPrompt(prompt, "Client Trends");
  }}
>
  Client Trends
</Button>
                                     <Button
  variant="outline"
  size="sm"
  onClick={() => {
    const prompt = buildPromptForCRM3({
      client: selectedClientForAnalysis,    // "All Clients" or a specific name
      surveyData
    });
    handleChatPrompt(prompt, "Topics of Interest");
  }}
>
Topics of Interest
</Button>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="space-y-4 max-h-80 overflow-y-auto">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p>Click a button above to get AI insights</p>
                    </div>
                  ) : (
                    chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-xs px-4 py-2 rounded-lg ${
                            message.type === "user" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-900"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-line">{message.content}</p>
                        </div>
                      </div>
                    ))
                  )}

                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-100 px-4 py-2 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                          <div
                            className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
                            style={{ animationDelay: "0.1s" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              Add Member to Engagement Record
            </DialogTitle>
            <DialogDescription>
              Add team members from your organization to view this client engagement record. Only the creator can add
              members.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveMember} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="member-name">Member Name</Label>
              <Input
                id="member-name"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Enter member name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="member-email">Email Address</Label>
              <Input
                id="member-email"
                type="email"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="member-role">Role</Label>
              <Select value={newMemberRole} onValueChange={setNewMemberRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="View only">View only</SelectItem>
                  <SelectItem value="can Edit">can Edit</SelectItem>
                  <SelectItem value="Admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <div className="text-xs text-slate-500 space-y-1">
                <p>
                  • <strong>View only:</strong> Can view the engagement record
                </p>
                <p>
                  • <strong>can Edit:</strong> Can view and edit the engagement record
                </p>
                <p>
                  • <strong>Admin:</strong> Same functions as the creator
                </p>
              </div>
            </div>

            {selectedRecordForMembers &&
              selectedRecordForMembers.members &&
              selectedRecordForMembers.members.length > 0 && (
                <div className="space-y-2">
                  <Label>Current Members</Label>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {selectedRecordForMembers.members.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                        <div>
                          <p className="text-sm font-medium">{member.name}</p>
                          <p className="text-xs text-slate-500">{member.email}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {member.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setMemberDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Member</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Engagement Record</DialogTitle>
            <DialogDescription>
              Make changes to the client engagement record. Click save when you're done.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-session">Session # to Edit</Label>
              <Select
                value={editSessionNumber.toString()}
                onValueChange={(value) => setEditSessionNumber(Number.parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select session to edit" />
                </SelectTrigger>
                <SelectContent>
                  {availableSessionsForEdit.map((session) => (
                    <SelectItem key={session} value={session.toString()}>
                      Session {session}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-staff-name">Staff In-Charge</Label>
              <Input
                id="edit-staff-name"
                value={editStaffName}
                onChange={(e) => setEditStaffName(e.target.value)}
                placeholder="Enter staff member name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-client-name">Client Name/Organisation</Label>
              <Input
                id="edit-client-name"
                value={editClientName}
                onChange={(e) => setEditClientName(e.target.value)}
                placeholder="Enter client name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-meeting-date" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Date
              </Label>
              <Input
                id="edit-meeting-date"
                type="date"
                value={editMeetingDate}
                onChange={(e) => setEditMeetingDate(e.target.value)}
                className="w-full"
              />
            </div>




            <div className="space-y-2">
              <Label htmlFor="edit-interests">Client Interests</Label>
              <Textarea
                id="edit-interests"
                value={editInterests}
                onChange={(e) => setEditInterests(e.target.value)}
                placeholder="Describe client interests, preferences, and needs..."
                rows={3}
                required
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Export to Excel
            </DialogTitle>
            <DialogDescription>Copy-paste the organized information for easier data-entry</DialogDescription>
          </DialogHeader>

          {shareRecord && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg border max-h-96 overflow-y-auto">
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
                  {generateExportText(shareRecord)}
                </pre>
              </div>

              <div className="flex justify-between items-center">
                <p className="text-sm text-slate-500">Ready to copy to clipboard for Excel data-entry</p>
                <Button
                  onClick={handleCopyToClipboard}
                  className="flex items-center gap-2"
                  variant={copySuccess ? "default" : "outline"}
                >
                  {copySuccess ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Click to copy
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
