export type Database = {
  public: {
    Tables: {
      cms_admins: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: { user_id?: string; created_at?: string };
        Relationships: [];
      };
      site_pages: {
        Row: {
          slug: string;
          title: string;
          body: string;
          seo_title: string | null;
          seo_description: string | null;
          updated_at: string;
        };
        Insert: {
          slug: string;
          title: string;
          body: string;
          seo_title?: string | null;
          seo_description?: string | null;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          body?: string;
          seo_title?: string | null;
          seo_description?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      blog_posts: {
        Row: {
          id: string;
          slug: string;
          title: string;
          excerpt: string;
          body: string;
          seo_title: string | null;
          seo_description: string | null;
          status: "draft" | "published";
          created_at: string;
          updated_at: string;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          excerpt: string;
          body: string;
          seo_title?: string | null;
          seo_description?: string | null;
          status?: "draft" | "published";
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          excerpt?: string;
          body?: string;
          seo_title?: string | null;
          seo_description?: string | null;
          status?: "draft" | "published";
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Relationships: [];
      };
      tool_content: {
        Row: {
          slug: string;
          card_description: string | null;
          seo_title: string | null;
          seo_description: string | null;
          content_heading: string | null;
          body: string | null;
          updated_at: string;
        };
        Insert: {
          slug: string;
          card_description?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          content_heading?: string | null;
          body?: string | null;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          card_description?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          content_heading?: string | null;
          body?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      list_customer_accounts: {
        Args: { page_number: number };
        Returns: { id: string; full_name: string; email: string; registered: string; verified: boolean; last_login: string | null }[];
      };
      is_cms_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

