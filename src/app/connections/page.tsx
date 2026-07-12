"use client";

import { Sparkles, Handshake, Receipt } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MatchesTab } from "@/components/connections/matches-tab";
import { ConnectionsTab } from "@/components/connections/connections-tab";
import { TransactionsTab } from "@/components/connections/transactions-tab";

export default function ConnectionsPage() {
  return (
    <div className="animate-fade-up">
      <PageHeader
        index="03"
        label="CONNECTIONS // LEDGER"
        title="My Connections & Transactions"
        subtitle="Matches your agent found, people you've connected with, and the deals you've brokered."
      />

      <Tabs defaultValue="matches" className="w-full">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="matches" className="font-mono text-xs uppercase tracking-[0.14em]">
            <Sparkles className="size-4" />
            Matches
          </TabsTrigger>
          <TabsTrigger value="connections" className="font-mono text-xs uppercase tracking-[0.14em]">
            <Handshake className="size-4" />
            Connections
          </TabsTrigger>
          <TabsTrigger value="transactions" className="font-mono text-xs uppercase tracking-[0.14em]">
            <Receipt className="size-4" />
            Transactions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matches" className="mt-4">
          <MatchesTab />
        </TabsContent>
        <TabsContent value="connections" className="mt-4">
          <ConnectionsTab />
        </TabsContent>
        <TabsContent value="transactions" className="mt-4">
          <TransactionsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
