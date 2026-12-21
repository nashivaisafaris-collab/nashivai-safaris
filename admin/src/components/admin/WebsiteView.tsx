'use client'

import { useState } from 'react'
import { ExternalLink, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { storefrontUrl } from '@/lib/adminApi'
import type { AdminApiPayload } from '@/types/admin'
import { ContactSettingsForm, FaqEditor } from './ContentEditors'
import { ReviewsEditor } from './ReviewsEditor'
import { ArticleEditSheet, HeroSlidesEditor, PoliciesEditor } from './SitePageEditors'

export function WebsiteView({ data, onSaved }: { data: AdminApiPayload; onSaved: () => void }) {
  const [editingArticle, setEditingArticle] = useState<[string, string, string, number] | null>(null)
  const [isNewArticle, setIsNewArticle] = useState(false)

  return (
    <Tabs defaultValue="hero" className="space-y-4">
      <TabsList className="flex h-auto flex-wrap justify-start gap-1">
        <TabsTrigger value="hero">Hero &amp; Policies</TabsTrigger>
        <TabsTrigger value="contact">Contact &amp; Social</TabsTrigger>
        <TabsTrigger value="journal">Journal ({data.articles.length})</TabsTrigger>
        <TabsTrigger value="reviews">Guest Reviews ({data.reviews.length})</TabsTrigger>
        <TabsTrigger value="faqs">FAQs ({data.faq.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="hero" className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <HeroSlidesEditor key={data.settings.revisions.hero} data={data} onSaved={onSaved} />
          <PoliciesEditor key={data.settings.revisions.policies} data={data} onSaved={onSaved} />
        </div>
      </TabsContent>

      <TabsContent value="contact">
        <ContactSettingsForm key={data.settings.revisions.contact} data={data} onSaved={onSaved} />
      </TabsContent>

      <TabsContent value="journal">
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Travel Journal ({data.articles.length})</CardTitle>
              <CardDescription>Publish field notes and travel stories shown on /journal.</CardDescription>
            </div>
            <Button
              size="sm"
              className="studio-press"
              onClick={() => {
                setIsNewArticle(true)
                setEditingArticle(['NEW', '', '', Number(Object.keys(data.photos)[0] || 72)])
              }}
            >
              <Plus className="size-4" /> New story
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Story</TableHead>
                  <TableHead>Cover photo</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.articles.map((article) => {
                  const [id, title, , pic] = article
                  return (
                    <TableRow key={id}>
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={`/assets/${pic}.webp`}
                            alt={title}
                            className="size-9 rounded border object-cover"
                            loading="lazy"
                          />
                          <div>
                            <span className="mr-1.5 font-mono text-xs text-muted-foreground">{id}</span>
                            <span className="font-medium">{title}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="max-w-[240px] truncate">{data.photos[pic] || `P${pic}`}</Badge>
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="studio-press"
                            onClick={() => {
                              setIsNewArticle(false)
                              setEditingArticle(article)
                            }}
                          >
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" asChild>
                            <a href={storefrontUrl(`/journal/${id.toLowerCase()}`)} target="_blank" rel="noopener noreferrer">
                              Read <ExternalLink className="size-3.5" />
                            </a>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <ArticleEditSheet
          key={(editingArticle?.[0] || '') + ':' + (isNewArticle ? 'new' : data.settings.revisions.articles)}
          article={editingArticle}
          isNew={isNewArticle}
          photos={data.photos}
          revision={data.settings.revisions.articles}
          onClose={() => {
            setEditingArticle(null)
            setIsNewArticle(false)
          }}
          onSaved={onSaved}
        />
      </TabsContent>

      <TabsContent value="reviews">
        <ReviewsEditor reviews={data.reviews} onSaved={onSaved} />
      </TabsContent>

      <TabsContent value="faqs">
        <FaqEditor key={data.settings.revisions.faq + ':' + data.faq.length} data={data} onSaved={onSaved} />
      </TabsContent>
    </Tabs>
  )
}
