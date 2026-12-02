export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.17';
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_label: string;
          created_at: string;
          details: NonNullable<Json>;
          id: number;
          target_id: string | null;
          target_label: string;
          target_type: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_label?: string;
          created_at?: string;
          details?: NonNullable<Json>;
          id?: never;
          target_id?: string | null;
          target_label?: string;
          target_type: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_label?: string;
          created_at?: string;
          details?: NonNullable<Json>;
          id?: never;
          target_id?: string | null;
          target_label?: string;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'admin_audit_log_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      decks: {
        Row: {
          color_identity: string;
          commander_image: string | null;
          commander_name: string | null;
          created_at: string;
          id: string;
          name: string;
          profile_id: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          color_identity?: string;
          commander_image?: string | null;
          commander_name?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          profile_id: string;
          url: string;
        };
        Update: {
          color_identity?: string;
          commander_image?: string | null;
          commander_name?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          profile_id?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'decks_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      failed_login_attempts: {
        Row: {
          account_id: string | null;
          attempted_at: string;
          browser: string;
          city: string;
          country: string;
          device_type: string;
          email_hash: string;
          email_masked: string;
          id: number;
          ip_address: string | null;
          operating_system: string;
        };
        ComputedFields: never;
        Insert: {
          account_id?: string | null;
          attempted_at?: string;
          browser: string;
          city: string;
          country: string;
          device_type: string;
          email_hash: string;
          email_masked: string;
          id?: never;
          ip_address?: string | null;
          operating_system: string;
        };
        Update: {
          account_id?: string | null;
          attempted_at?: string;
          browser?: string;
          city?: string;
          country?: string;
          device_type?: string;
          email_hash?: string;
          email_masked?: string;
          id?: never;
          ip_address?: string | null;
          operating_system?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'failed_login_attempts_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      login_accesses: {
        Row: {
          accessed_at: string;
          account_id: string;
          browser: string;
          city: string;
          country: string;
          device_type: string;
          id: number;
          ip_address: unknown;
          operating_system: string;
        };
        ComputedFields: never;
        Insert: {
          accessed_at?: string;
          account_id: string;
          browser?: string;
          city?: string;
          country?: string;
          device_type?: string;
          id?: never;
          ip_address?: unknown;
          operating_system?: string;
        };
        Update: {
          accessed_at?: string;
          account_id?: string;
          browser?: string;
          city?: string;
          country?: string;
          device_type?: string;
          id?: never;
          ip_address?: unknown;
          operating_system?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'login_accesses_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      players: {
        Row: {
          avatar_url: string | null;
          deck_colors: string;
          deck_commander: string | null;
          deck_commander_image: string | null;
          deck_id: string | null;
          deck_name: string | null;
          deck_url: string | null;
          id: string;
          is_active: boolean;
          name: string;
          normalized_name: string | null;
          profile_id: string | null;
          tie_breaker: number;
          tournament_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          deck_colors?: string;
          deck_commander?: string | null;
          deck_commander_image?: string | null;
          deck_id?: string | null;
          deck_name?: string | null;
          deck_url?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          normalized_name?: never;
          profile_id?: string | null;
          tie_breaker?: number;
          tournament_id: string;
        };
        Update: {
          avatar_url?: string | null;
          deck_colors?: string;
          deck_commander?: string | null;
          deck_commander_image?: string | null;
          deck_id?: string | null;
          deck_name?: string | null;
          deck_url?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          normalized_name?: never;
          profile_id?: string | null;
          tie_breaker?: number;
          tournament_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'players_deck_id_fkey';
            columns: ['deck_id'];
            isOneToOne: false;
            referencedRelation: 'decks';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'players_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'players_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: false;
            referencedRelation: 'published_tournament_snapshot';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'players_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: false;
            referencedRelation: 'tournaments';
            referencedColumns: ['id'];
          },
        ];
      };
      pod_players: {
        Row: {
          player_id: string;
          pod_id: string;
        };
        ComputedFields: never;
        Insert: {
          player_id: string;
          pod_id: string;
        };
        Update: {
          player_id?: string;
          pod_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pod_players_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'pod_players_pod_id_fkey';
            columns: ['pod_id'];
            isOneToOne: false;
            referencedRelation: 'pods';
            referencedColumns: ['id'];
          },
        ];
      };
      pod_results: {
        Row: {
          first_blood: boolean;
          is_dead: boolean;
          kills: number;
          outcome: Database['public']['Enums']['pod_result_outcome'] | null;
          player_id: string;
          pod_id: string;
          points: number;
          position: number | null;
          win_method: string | null;
        };
        ComputedFields: never;
        Insert: {
          first_blood?: boolean;
          is_dead?: boolean;
          kills?: number;
          outcome?: Database['public']['Enums']['pod_result_outcome'] | null;
          player_id: string;
          pod_id: string;
          points?: number;
          position?: number | null;
          win_method?: string | null;
        };
        Update: {
          first_blood?: boolean;
          is_dead?: boolean;
          kills?: number;
          outcome?: Database['public']['Enums']['pod_result_outcome'] | null;
          player_id?: string;
          pod_id?: string;
          points?: number;
          position?: number | null;
          win_method?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'pod_results_player_id_fkey';
            columns: ['player_id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'pod_results_pod_id_fkey';
            columns: ['pod_id'];
            isOneToOne: false;
            referencedRelation: 'pods';
            referencedColumns: ['id'];
          },
        ];
      };
      pods: {
        Row: {
          finished_at: string | null;
          id: string;
          notes: string | null;
          number: number;
          result_type: Database['public']['Enums']['result_type'] | null;
          round_id: string;
        };
        ComputedFields: never;
        Insert: {
          finished_at?: string | null;
          id?: string;
          notes?: string | null;
          number: number;
          result_type?: Database['public']['Enums']['result_type'] | null;
          round_id: string;
        };
        Update: {
          finished_at?: string | null;
          id?: string;
          notes?: string | null;
          number?: number;
          result_type?: Database['public']['Enums']['result_type'] | null;
          round_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pods_round_id_fkey';
            columns: ['round_id'];
            isOneToOne: false;
            referencedRelation: 'rounds';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          auth_provider: string;
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          legal_consent_required: boolean;
          nickname: string;
          privacy_accepted_at: string | null;
          privacy_version: string | null;
          profile_visibility: string;
          role: Database['public']['Enums']['app_role'];
          role_locked: boolean;
          suspended_at: string | null;
          suspended_reason: string | null;
          terms_accepted_at: string | null;
          terms_version: string | null;
        };
        ComputedFields: never;
        Insert: {
          auth_provider?: string;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          legal_consent_required?: boolean;
          nickname: string;
          privacy_accepted_at?: string | null;
          privacy_version?: string | null;
          profile_visibility?: string;
          role?: Database['public']['Enums']['app_role'];
          role_locked?: boolean;
          suspended_at?: string | null;
          suspended_reason?: string | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
        };
        Update: {
          auth_provider?: string;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          legal_consent_required?: boolean;
          nickname?: string;
          privacy_accepted_at?: string | null;
          privacy_version?: string | null;
          profile_visibility?: string;
          role?: Database['public']['Enums']['app_role'];
          role_locked?: boolean;
          suspended_at?: string | null;
          suspended_reason?: string | null;
          terms_accepted_at?: string | null;
          terms_version?: string | null;
        };
        Relationships: [];
      };
      rounds: {
        Row: {
          ended_at: string | null;
          id: string;
          number: number;
          seed: number;
          started_at: string | null;
          status: Database['public']['Enums']['round_status'];
          tournament_id: string;
        };
        ComputedFields: never;
        Insert: {
          ended_at?: string | null;
          id?: string;
          number: number;
          seed: number;
          started_at?: string | null;
          status?: Database['public']['Enums']['round_status'];
          tournament_id: string;
        };
        Update: {
          ended_at?: string | null;
          id?: string;
          number?: number;
          seed?: number;
          started_at?: string | null;
          status?: Database['public']['Enums']['round_status'];
          tournament_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rounds_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: false;
            referencedRelation: 'published_tournament_snapshot';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'rounds_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: false;
            referencedRelation: 'tournaments';
            referencedColumns: ['id'];
          },
        ];
      };
      tournament_join_links: {
        Row: {
          code: string;
          created_at: string;
          revoked_at: string | null;
          token: string;
          tournament_id: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          revoked_at?: string | null;
          token: string;
          tournament_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          revoked_at?: string | null;
          token?: string;
          tournament_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tournament_join_links_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: true;
            referencedRelation: 'published_tournament_snapshot';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tournament_join_links_tournament_id_fkey';
            columns: ['tournament_id'];
            isOneToOne: true;
            referencedRelation: 'tournaments';
            referencedColumns: ['id'];
          },
        ];
      };
      tournaments: {
        Row: {
          created_at: string;
          format: string;
          id: string;
          information: string;
          is_public: boolean;
          max_bracket: number | null;
          max_players: number;
          max_tables: number;
          name: string;
          owner_id: string;
          planned_rounds: number;
          public_slug: string;
          rule_tags: string[];
          status: Database['public']['Enums']['tournament_status'];
          tracks_first_blood: boolean;
          tracks_kills: boolean;
          tracks_win_method: boolean;
          win_methods: string[];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          format?: string;
          id?: string;
          information?: string;
          is_public?: boolean;
          max_bracket?: number | null;
          max_players?: number;
          max_tables?: number;
          name: string;
          owner_id: string;
          planned_rounds: number;
          public_slug?: string;
          rule_tags?: string[];
          status?: Database['public']['Enums']['tournament_status'];
          tracks_first_blood?: boolean;
          tracks_kills?: boolean;
          tracks_win_method?: boolean;
          win_methods?: string[];
        };
        Update: {
          created_at?: string;
          format?: string;
          id?: string;
          information?: string;
          is_public?: boolean;
          max_bracket?: number | null;
          max_players?: number;
          max_tables?: number;
          name?: string;
          owner_id?: string;
          planned_rounds?: number;
          public_slug?: string;
          rule_tags?: string[];
          status?: Database['public']['Enums']['tournament_status'];
          tracks_first_blood?: boolean;
          tracks_kills?: boolean;
          tracks_win_method?: boolean;
          win_methods?: string[];
        };
        Relationships: [
          {
            foreignKeyName: 'tournaments_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      latest_login_accesses: {
        Row: {
          accessed_at: string | null;
          account_id: string | null;
          browser: string | null;
          city: string | null;
          country: string | null;
          device_type: string | null;
          ip_address: unknown;
          operating_system: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'login_accesses_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      published_tournament_snapshot: {
        Row: {
          format: string | null;
          id: string | null;
          name: string | null;
          public_slug: string | null;
          round_number: number | null;
          round_status: Database['public']['Enums']['round_status'] | null;
          status: Database['public']['Enums']['tournament_status'] | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      account_id_for_email: {
        Args: { candidate_email: string };
        Returns: string;
      };
      admin_access_stats: { Args: { p_days?: number }; Returns: Json };
      admin_failed_logins: {
        Args: { p_account?: string; p_limit?: number };
        Returns: {
          account_id: string;
          attempted_at: string;
          browser: string;
          city: string;
          country: string;
          device_type: string;
          email_masked: string;
          ip_masked: string;
          operating_system: string;
        }[];
      };
      audit_account_label: { Args: { account: string }; Returns: string };
      available_nickname: {
        Args: { base: string; exclude_id?: string };
        Returns: string;
      };
      complete_expired_rounds: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      complete_google_signup_role: {
        Args: { next_role: Database['public']['Enums']['app_role'] };
        Returns: undefined;
      };
      complete_signup_role: {
        Args: { next_role: Database['public']['Enums']['app_role'] };
        Returns: undefined;
      };
      create_or_rotate_tournament_join_link: {
        Args: { p_tournament_id: string };
        Returns: string;
      };
      delete_tournament: { Args: { tournament_id: string }; Returns: undefined };
      finalize_idle_tournaments: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      generate_tournament_join_code: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      get_joinable_tournament: {
        Args: { p_token: string };
        Returns: {
          available_slots: number;
          format: string;
          name: string;
          tournament_id: string;
        }[];
      };
      get_my_player_statistics: {
        Args: Record<PropertyKey, never>;
        Returns: {
          draws: number;
          kills: number;
          losses: number;
          podiums: number;
          points: number;
          rounds_played: number;
          tournaments_played: number;
          wins: number;
        }[];
      };
      get_my_player_tournament_results: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          draws: number;
          format: string;
          is_final: boolean;
          kills: number;
          losses: number;
          name: string;
          player_count: number;
          points: number;
          position: number;
          public_slug: string;
          rounds_played: number;
          tournament_id: string;
          wins: number;
        }[];
      };
      get_my_player_tournaments: {
        Args: Record<PropertyKey, never>;
        Returns: {
          completed_round_count: number;
          created_at: string;
          deck_colors: string;
          deck_commander: string;
          deck_commander_image: string;
          deck_id: string;
          deck_locked: boolean;
          deck_name: string;
          format: string;
          name: string;
          participant_name: string;
          planned_rounds: number;
          public_slug: string;
          round_count: number;
          status: Database['public']['Enums']['tournament_status'];
          tournament_id: string;
        }[];
      };
      get_my_player_win_methods: {
        Args: Record<PropertyKey, never>;
        Returns: {
          average_win_seconds: number;
          win_method: string;
          wins: number;
        }[];
      };
      get_my_player_win_times: {
        Args: Record<PropertyKey, never>;
        Returns: {
          average_win_seconds: number;
          fastest_win_seconds: number;
          timed_wins: number;
        }[];
      };
      get_my_recent_results: {
        Args: { p_limit?: number };
        Returns: {
          kills: number;
          outcome: string;
          points: number;
          round_number: number;
          tournament_name: string;
        }[];
      };
      get_public_profile: { Args: { p_nickname: string }; Returns: Json };
      get_public_tournament: { Args: { slug: string }; Returns: Json };
      get_tournament_join_code: {
        Args: { p_tournament_id: string };
        Returns: string;
      };
      get_tournament_join_link: {
        Args: { p_tournament_id: string };
        Returns: string;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_nickname_available: { Args: { candidate: string }; Returns: boolean };
      is_organizer: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_tournament_owner: { Args: { tid: string }; Returns: boolean };
      join_tournament: {
        Args: { p_name: string; p_token: string };
        Returns: Json;
      };
      masked_ip: { Args: { ip: string }; Returns: string };
      record_legal_consent: {
        Args: {
          accepted_privacy_version: string;
          accepted_terms_version: string;
        };
        Returns: undefined;
      };
      revoke_tournament_join_link: {
        Args: { p_tournament_id: string };
        Returns: undefined;
      };
      save_tournament_snapshot: { Args: { snapshot: Json }; Returns: undefined };
      set_my_tournament_deck: {
        Args: { p_deck_id: string; p_tournament_id: string };
        Returns: undefined;
      };
      set_profile_role: {
        Args: {
          next_role: Database['public']['Enums']['app_role'];
          target_profile_id: string;
        };
        Returns: undefined;
      };
      tournament_deck_locked: {
        Args: { p_tournament_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: 'organizer' | 'admin' | 'super_admin' | 'player';
      pod_result_outcome: 'win' | 'loss' | 'draw';
      result_type: 'normal' | 'combo' | 'empate';
      round_status: 'borrador' | 'activa' | 'completada';
      tournament_status: 'borrador' | 'activo' | 'finalizado';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ['organizer', 'admin', 'super_admin', 'player'],
      pod_result_outcome: ['win', 'loss', 'draw'],
      result_type: ['normal', 'combo', 'empate'],
      round_status: ['borrador', 'activa', 'completada'],
      tournament_status: ['borrador', 'activo', 'finalizado'],
    },
  },
} as const;
