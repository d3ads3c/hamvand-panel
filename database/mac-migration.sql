--
-- PostgreSQL database dump
--

\restrict B7Q6itzs7zfvDldpj6DwpYA7Wv9DBRFvMKdKpQ0qs6D8RHycQR6ekR5RiYyFzIZ

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

-- Started on 2026-12-16 20:42:20 +0330

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 2 (class 3079 OID 41240)
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- TOC entry 4159 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 220 (class 1259 OID 41278)
-- Name: articles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.articles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    excerpt text NOT NULL,
    body jsonb DEFAULT '[]'::jsonb NOT NULL,
    image_url text DEFAULT '/img/charity-donate.png'::text NOT NULL,
    image_alt text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT articles_body_check CHECK ((jsonb_typeof(body) = 'array'::text)),
    CONSTRAINT articles_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'published'::text, 'archived'::text])))
);


ALTER TABLE public.articles OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 41303)
-- Name: auth_otps; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.auth_otps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    phone text NOT NULL,
    code_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    attempt_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT auth_otps_attempt_count_check CHECK ((attempt_count >= 0))
);


ALTER TABLE public.auth_otps OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 41318)
-- Name: campaigns; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.campaigns (
    id integer CONSTRAINT campains_id_not_null NOT NULL,
    name text CONSTRAINT campains_name_not_null NOT NULL,
    "desc" text CONSTRAINT campains_desc_not_null NOT NULL,
    target integer DEFAULT 0 CONSTRAINT campains_target_not_null NOT NULL,
    donated integer DEFAULT 0 CONSTRAINT campains_donated_not_null NOT NULL,
    start_date timestamp with time zone CONSTRAINT campains_start_date_not_null NOT NULL,
    end_date timestamp with time zone CONSTRAINT campains_end_date_not_null NOT NULL,
    status character varying CONSTRAINT campains_status_not_null NOT NULL,
    slug text CONSTRAINT campains_slug_not_null NOT NULL,
    img text NOT NULL
);


ALTER TABLE public.campaigns OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 41335)
-- Name: campains_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.campains_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.campains_id_seq OWNER TO postgres;

--
-- TOC entry 4160 (class 0 OID 0)
-- Dependencies: 223
-- Name: campains_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.campains_id_seq OWNED BY public.campaigns.id;


--
-- TOC entry 224 (class 1259 OID 41336)
-- Name: contact_messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.contact_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    subject text,
    body text NOT NULL,
    status text DEFAULT 'new'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT contact_messages_body_check CHECK (((char_length(body) >= 5) AND (char_length(body) <= 5000))),
    CONSTRAINT contact_messages_email_check CHECK ((char_length(email) <= 254)),
    CONSTRAINT contact_messages_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 100))),
    CONSTRAINT contact_messages_status_check CHECK ((status = ANY (ARRAY['new'::text, 'in_progress'::text, 'resolved'::text, 'spam'::text])))
);


ALTER TABLE public.contact_messages OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 41354)
-- Name: customer_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.customer_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    customer_id integer NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.customer_sessions OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 41366)
-- Name: customers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.customers (
    id integer NOT NULL,
    phone character varying NOT NULL,
    red_date timestamp with time zone NOT NULL,
    status character varying NOT NULL,
    sub text NOT NULL,
    full_name text,
    email text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.customers OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 41378)
-- Name: customers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.customers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.customers_id_seq OWNER TO postgres;

--
-- TOC entry 4161 (class 0 OID 0)
-- Dependencies: 227
-- Name: customers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.customers_id_seq OWNED BY public.customers.id;


--
-- TOC entry 241 (class 1259 OID 41650)
-- Name: donations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.donations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    customer_id integer,
    campaign_id integer,
    poyesh_id integer,
    amount_toman bigint NOT NULL,
    refunded_amount_toman bigint DEFAULT 0 NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    donor_name_snapshot text,
    donor_email_snapshot text,
    donor_phone_snapshot text,
    is_anonymous boolean DEFAULT false NOT NULL,
    donor_message text,
    confirmed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    activity_kind text GENERATED ALWAYS AS (
CASE
    WHEN (campaign_id IS NOT NULL) THEN 'campaign'::text
    WHEN (poyesh_id IS NOT NULL) THEN 'poyesh'::text
    ELSE NULL::text
END) STORED,
    activity_id integer,
    CONSTRAINT donations_amount_toman_check CHECK ((amount_toman >= 1000)),
    CONSTRAINT donations_check CHECK (((refunded_amount_toman >= 0) AND (refunded_amount_toman <= amount_toman))),
    CONSTRAINT donations_one_target CHECK ((num_nonnulls(campaign_id, poyesh_id) <= 1)),
    CONSTRAINT donations_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'failed'::text, 'cancelled'::text, 'refunded'::text])))
);


ALTER TABLE public.donations OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 41379)
-- Name: gallary; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.gallary (
    id integer NOT NULL,
    title character varying NOT NULL,
    "desc" character varying,
    link text NOT NULL,
    status character varying NOT NULL,
    views integer DEFAULT 0
);


ALTER TABLE public.gallary OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 41389)
-- Name: gallary_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.gallary_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.gallary_id_seq OWNER TO postgres;

--
-- TOC entry 4162 (class 0 OID 0)
-- Dependencies: 229
-- Name: gallary_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.gallary_id_seq OWNED BY public.gallary.id;


--
-- TOC entry 230 (class 1259 OID 41390)
-- Name: home_slides; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.home_slides (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    description text NOT NULL,
    image_url text NOT NULL,
    image_alt text NOT NULL,
    link_url text NOT NULL,
    action_label text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT home_slides_check CHECK (((ends_at IS NULL) OR (starts_at IS NULL) OR (ends_at >= starts_at)))
);


ALTER TABLE public.home_slides OWNER TO postgres;

--
-- TOC entry 231 (class 1259 OID 41413)
-- Name: impact_stats; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.impact_stats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    label text NOT NULL,
    value numeric(18,2) NOT NULL,
    suffix text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    source_note text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT impact_stats_value_check CHECK ((value >= (0)::numeric))
);


ALTER TABLE public.impact_stats OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 41429)
-- Name: noncash_submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.noncash_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    kind text NOT NULL,
    category text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    location text,
    details text NOT NULL,
    availability text,
    status text DEFAULT 'new'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT noncash_submissions_availability_check CHECK (((availability IS NULL) OR (char_length(availability) <= 160))),
    CONSTRAINT noncash_submissions_category_check CHECK (((char_length(category) >= 2) AND (char_length(category) <= 100))),
    CONSTRAINT noncash_submissions_details_check CHECK (((char_length(details) >= 5) AND (char_length(details) <= 1000))),
    CONSTRAINT noncash_submissions_kind_check CHECK ((kind = ANY (ARRAY['goods'::text, 'skill'::text]))),
    CONSTRAINT noncash_submissions_location_check CHECK (((location IS NULL) OR (char_length(location) <= 100))),
    CONSTRAINT noncash_submissions_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 100))),
    CONSTRAINT noncash_submissions_phone_check CHECK (((char_length(phone) >= 5) AND (char_length(phone) <= 30))),
    CONSTRAINT noncash_submissions_status_check CHECK ((status = ANY (ARRAY['new'::text, 'in_progress'::text, 'resolved'::text, 'spam'::text])))
);


ALTER TABLE public.noncash_submissions OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 41453)
-- Name: otp; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.otp (
    id integer NOT NULL,
    phone character varying NOT NULL,
    code integer NOT NULL,
    status character varying NOT NULL
);


ALTER TABLE public.otp OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 41462)
-- Name: otp_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.otp_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.otp_id_seq OWNER TO postgres;

--
-- TOC entry 4163 (class 0 OID 0)
-- Dependencies: 234
-- Name: otp_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.otp_id_seq OWNED BY public.otp.id;


--
-- TOC entry 235 (class 1259 OID 41463)
-- Name: panel_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.panel_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.panel_sessions OWNER TO postgres;

--
-- TOC entry 236 (class 1259 OID 41475)
-- Name: panel_users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.panel_users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    full_name text NOT NULL,
    password_hash text NOT NULL,
    permissions text[] DEFAULT ARRAY[]::text[] NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_super_admin boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT panel_users_permissions_check CHECK ((permissions <@ ARRAY['dashboard'::text, 'campaigns'::text, 'products'::text, 'orders'::text, 'supporters'::text, 'payments'::text, 'members'::text, 'settings'::text]))
);


ALTER TABLE public.panel_users OWNER TO postgres;

--
-- TOC entry 237 (class 1259 OID 41496)
-- Name: poyesh; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.poyesh (
    id integer NOT NULL,
    title character varying NOT NULL,
    "desc" text NOT NULL,
    status text NOT NULL,
    serial text NOT NULL,
    slug text NOT NULL,
    img text DEFAULT '/img/charity-donate.png'::text NOT NULL
);


ALTER TABLE public.poyesh OWNER TO postgres;

--
-- TOC entry 238 (class 1259 OID 41509)
-- Name: poyesh_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.poyesh_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.poyesh_id_seq OWNER TO postgres;

--
-- TOC entry 4164 (class 0 OID 0)
-- Dependencies: 238
-- Name: poyesh_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.poyesh_id_seq OWNED BY public.poyesh.id;


--
-- TOC entry 239 (class 1259 OID 41510)
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    product_type text NOT NULL,
    summary text NOT NULL,
    description text NOT NULL,
    features jsonb DEFAULT '[]'::jsonb NOT NULL,
    image_url text DEFAULT '/img/charity-donate.png'::text NOT NULL,
    image_alt text DEFAULT ''::text NOT NULL,
    price_toman bigint NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    options_schema jsonb DEFAULT '{}'::jsonb NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT products_features_check CHECK ((jsonb_typeof(features) = 'array'::text)),
    CONSTRAINT products_options_schema_check CHECK ((jsonb_typeof(options_schema) = 'object'::text)),
    CONSTRAINT products_price_toman_check CHECK ((price_toman >= 0)),
    CONSTRAINT products_product_type_check CHECK ((product_type = ANY (ARRAY['tree'::text, 'banner'::text]))),
    CONSTRAINT products_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'published'::text, 'archived'::text])))
);


ALTER TABLE public.products OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 41545)
-- Name: programs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.programs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    summary text NOT NULL,
    description text NOT NULL,
    image_url text DEFAULT '/img/charity-donate.png'::text NOT NULL,
    image_alt text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT programs_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'published'::text, 'archived'::text])))
);


ALTER TABLE public.programs OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 49468)
-- Name: reviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_id integer,
    poyesh_id integer,
    reviewer_name text NOT NULL,
    rating smallint NOT NULL,
    body text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT reviews_one_target CHECK ((num_nonnulls(campaign_id, poyesh_id) = 1)),
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5))),
    CONSTRAINT reviews_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);


ALTER TABLE public.reviews OWNER TO postgres;

--
-- TOC entry 242 (class 1259 OID 49437)
-- Name: transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_id integer,
    poyesh_id integer,
    amount bigint NOT NULL,
    donor_name text,
    donor_phone text,
    payment_method text,
    tracking_code text,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    CONSTRAINT transactions_amount_check CHECK ((amount > 0)),
    CONSTRAINT transactions_one_target CHECK ((num_nonnulls(campaign_id, poyesh_id) = 1)),
    CONSTRAINT transactions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'paid'::text, 'failed'::text, 'refunded'::text])))
);


ALTER TABLE public.transactions OWNER TO postgres;

--
-- TOC entry 3794 (class 2604 OID 49431)
-- Name: campaigns id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.campaigns ALTER COLUMN id SET DEFAULT nextval('public.campains_id_seq'::regclass);


--
-- TOC entry 3802 (class 2604 OID 49432)
-- Name: customers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers ALTER COLUMN id SET DEFAULT nextval('public.customers_id_seq'::regclass);


--
-- TOC entry 3804 (class 2604 OID 49433)
-- Name: gallary id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gallary ALTER COLUMN id SET DEFAULT nextval('public.gallary_id_seq'::regclass);


--
-- TOC entry 3818 (class 2604 OID 49434)
-- Name: otp id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp ALTER COLUMN id SET DEFAULT nextval('public.otp_id_seq'::regclass);


--
-- TOC entry 3827 (class 2604 OID 49435)
-- Name: poyesh id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.poyesh ALTER COLUMN id SET DEFAULT nextval('public.poyesh_id_seq'::regclass);


--
-- TOC entry 4130 (class 0 OID 41278)
-- Dependencies: 220
-- Data for Name: articles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.articles (id, slug, title, category, excerpt, body, image_url, image_alt, status, published_at, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 4131 (class 0 OID 41303)
-- Dependencies: 221
-- Data for Name: auth_otps; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.auth_otps (id, phone, code_hash, expires_at, consumed_at, attempt_count, created_at) FROM stdin;
29e4912b-3566-4929-9c8d-d776f350a019	09102452707	bd2fce89ff88fea0f6eae60de6a701104abbf8f6f61c6d4eaa9fb044b7472533	2026-12-07 17:16:57.35+03:30	2026-12-07 17:12:07.361558+03:30	0	2026-12-07 17:11:57.351174+03:30
20d099d0-018a-41e3-a71f-ce423fc350f9	09102452707	36f6a2b8a05768797b1b6a8866f16d8480f413f771c832830d19b1b31df3b3bb	2026-12-07 17:21:52.125+03:30	2026-12-07 17:17:02.129797+03:30	0	2026-12-07 17:16:52.126463+03:30
f69fcfa3-affc-4613-87a5-41253835d214	09354344001	eb61df342543255afbbb2f00c4e31e84f141d2bc8a80898ad37510a0bde60451	2026-12-07 17:22:44.131+03:30	2026-12-07 17:17:54.136804+03:30	0	2026-12-07 17:17:44.133067+03:30
94b356c2-235d-4eca-af9c-7d372eb7894f	09102452707	6f5acb1598e55e55ae7f5871aa5c5e604e679ac02d787bce008ce95ae418d8ba	2026-12-16 19:48:32.338+03:30	2026-12-16 19:43:56.619775+03:30	0	2026-12-16 19:43:32.339334+03:30
\.


--
-- TOC entry 4132 (class 0 OID 41318)
-- Dependencies: 222
-- Data for Name: campaigns; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.campaigns (id, name, "desc", target, donated, start_date, end_date, status, slug, img) FROM stdin;
1	test	test	40000000	0	2026-12-18 18:45:00+03:30	2026-12-25 19:46:00+03:30	فعال	test-	https://hamvand.net/_next/image?url=%2Fimg%2Fdonate-school.jpg&w=1080&q=75
\.


--
-- TOC entry 4134 (class 0 OID 41336)
-- Dependencies: 224
-- Data for Name: contact_messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.contact_messages (id, name, email, subject, body, status, created_at) FROM stdin;
\.


--
-- TOC entry 4135 (class 0 OID 41354)
-- Dependencies: 225
-- Data for Name: customer_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customer_sessions (id, customer_id, token_hash, expires_at, revoked_at, created_at) FROM stdin;
dde080dd-17d4-4d7b-9a9b-5860ad4085d5	1	967790b2a7526776935ec8e185c3c4035dca20eb53b1d96feefeda620c04877b	2027-01-15 19:43:56.619775+03:30	\N	2026-12-16 19:43:56.619775+03:30
\.


--
-- TOC entry 4136 (class 0 OID 41366)
-- Dependencies: 226
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customers (id, phone, red_date, status, sub, full_name, email, updated_at) FROM stdin;
1	09102452707	2026-12-16 19:43:56.619775+03:30	active		نیما نیک عمل	\N	2026-12-16 19:52:17.255378+03:30
\.


--
-- TOC entry 4151 (class 0 OID 41650)
-- Dependencies: 241
-- Data for Name: donations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.donations (id, customer_id, campaign_id, poyesh_id, amount_toman, refunded_amount_toman, status, donor_name_snapshot, donor_email_snapshot, donor_phone_snapshot, is_anonymous, donor_message, confirmed_at, created_at, updated_at, activity_id) FROM stdin;
\.


--
-- TOC entry 4138 (class 0 OID 41379)
-- Dependencies: 228
-- Data for Name: gallary; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.gallary (id, title, "desc", link, status, views) FROM stdin;
\.


--
-- TOC entry 4140 (class 0 OID 41390)
-- Dependencies: 230
-- Data for Name: home_slides; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.home_slides (id, title, category, description, image_url, image_alt, link_url, action_label, sort_order, is_active, starts_at, ends_at, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 4141 (class 0 OID 41413)
-- Dependencies: 231
-- Data for Name: impact_stats; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.impact_stats (id, label, value, suffix, sort_order, is_active, source_note, updated_at) FROM stdin;
\.


--
-- TOC entry 4142 (class 0 OID 41429)
-- Dependencies: 232
-- Data for Name: noncash_submissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.noncash_submissions (id, kind, category, name, phone, location, details, availability, status, created_at) FROM stdin;
ef314f47-05ab-4caa-8240-795ac0d7ea0d	goods	سایر کالاها	نیما نیک عمل	09354244001	\N	addaaddas	\N	new	2026-12-16 19:53:39.378961+03:30
17bba837-fc0e-480b-8d01-bdeac988d60a	goods	لوازم آموزشی	شیبشیبشیب	شیبشیبشب	\N	شیبشیب	\N	new	2026-12-16 20:26:16.773827+03:30
f4ec4aee-d702-486c-8324-f60dc2b6f175	goods	لوازم خانه و مسکن	شبیشبی	شیبشیب	شیب	شبیشب	\N	new	2026-12-16 20:26:27.32499+03:30
\.


--
-- TOC entry 4143 (class 0 OID 41453)
-- Dependencies: 233
-- Data for Name: otp; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.otp (id, phone, code, status) FROM stdin;
\.


--
-- TOC entry 4145 (class 0 OID 41463)
-- Dependencies: 235
-- Data for Name: panel_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.panel_sessions (id, user_id, token_hash, expires_at, revoked_at, created_at) FROM stdin;
674de451-01bb-4735-b927-eb6792de2822	55357db2-82c7-4613-923e-354c89b3c94a	8810cead741adb50080cb209add79d20d62956a6ef659a7cf1fb5f0858d366be	2026-12-14 17:10:10.588+03:30	\N	2026-12-07 17:10:10.589345+03:30
f64a8272-8219-414f-a73b-8e4cedb6410c	55357db2-82c7-4613-923e-354c89b3c94a	d97937404e663d700b091410a45eed8d9ff730bf96ddbfd7a06df7a0dacf74ec	2026-12-14 18:42:37.44+03:30	\N	2026-12-07 18:42:37.456111+03:30
dc8227de-9701-40f9-91bf-7debf2ee218b	55357db2-82c7-4613-923e-354c89b3c94a	5dd094ffd5e5289d54409f80815efb2727968c9057ec035155a0562483fd5581	2026-12-23 20:06:50.85+03:30	\N	2026-12-16 20:06:50.851122+03:30
\.


--
-- TOC entry 4146 (class 0 OID 41475)
-- Dependencies: 236
-- Data for Name: panel_users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.panel_users (id, email, full_name, password_hash, permissions, is_active, is_super_admin, created_at, updated_at) FROM stdin;
55357db2-82c7-4613-923e-354c89b3c94a	admin@hamvand.net	مدیر پنل	scrypt$e15a149598745e7f75f3ac54cd8b9e43$83f693d323dae05632d93e31eedd9f22e93af283caf2e501f0481a0991209a1af021359cd34dfbab23ef7c5e1cae49d5a71e67333211b9896376deead4e2d08b	{dashboard,campaigns,products,orders,supporters,payments,members,settings}	t	t	2026-12-07 17:10:10.451944+03:30	2026-12-07 17:10:10.451944+03:30
\.


--
-- TOC entry 4147 (class 0 OID 41496)
-- Dependencies: 237
-- Data for Name: poyesh; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.poyesh (id, title, "desc", status, serial, slug, img) FROM stdin;
\.


--
-- TOC entry 4149 (class 0 OID 41510)
-- Dependencies: 239
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (id, slug, name, category, product_type, summary, description, features, image_url, image_alt, price_toman, status, options_schema, sort_order, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 4150 (class 0 OID 41545)
-- Dependencies: 240
-- Data for Name: programs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.programs (id, slug, title, category, summary, description, image_url, image_alt, status, sort_order, published_at, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 4153 (class 0 OID 49468)
-- Dependencies: 243
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reviews (id, campaign_id, poyesh_id, reviewer_name, rating, body, status, created_at) FROM stdin;
\.


--
-- TOC entry 4152 (class 0 OID 49437)
-- Dependencies: 242
-- Data for Name: transactions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.transactions (id, campaign_id, poyesh_id, amount, donor_name, donor_phone, payment_method, tracking_code, status, created_at, paid_at) FROM stdin;
\.


--
-- TOC entry 4165 (class 0 OID 0)
-- Dependencies: 223
-- Name: campains_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.campains_id_seq', 1, false);


--
-- TOC entry 4166 (class 0 OID 0)
-- Dependencies: 227
-- Name: customers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.customers_id_seq', 1, true);


--
-- TOC entry 4167 (class 0 OID 0)
-- Dependencies: 229
-- Name: gallary_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.gallary_id_seq', 1, false);


--
-- TOC entry 4168 (class 0 OID 0)
-- Dependencies: 234
-- Name: otp_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.otp_id_seq', 1, false);


--
-- TOC entry 4169 (class 0 OID 0)
-- Dependencies: 238
-- Name: poyesh_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.poyesh_id_seq', 1, false);


--
-- TOC entry 3893 (class 2606 OID 41576)
-- Name: articles articles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT articles_pkey PRIMARY KEY (id);


--
-- TOC entry 3896 (class 2606 OID 41578)
-- Name: articles articles_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT articles_slug_key UNIQUE (slug);


--
-- TOC entry 3899 (class 2606 OID 41580)
-- Name: auth_otps auth_otps_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auth_otps
    ADD CONSTRAINT auth_otps_pkey PRIMARY KEY (id);


--
-- TOC entry 3903 (class 2606 OID 41582)
-- Name: campaigns campains_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campains_pk PRIMARY KEY (id);


--
-- TOC entry 3906 (class 2606 OID 41584)
-- Name: contact_messages contact_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contact_messages
    ADD CONSTRAINT contact_messages_pkey PRIMARY KEY (id);


--
-- TOC entry 3909 (class 2606 OID 41586)
-- Name: customer_sessions customer_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer_sessions
    ADD CONSTRAINT customer_sessions_pkey PRIMARY KEY (id);


--
-- TOC entry 3912 (class 2606 OID 41588)
-- Name: customer_sessions customer_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer_sessions
    ADD CONSTRAINT customer_sessions_token_hash_key UNIQUE (token_hash);


--
-- TOC entry 3915 (class 2606 OID 41590)
-- Name: customers customers_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pk PRIMARY KEY (id);


--
-- TOC entry 3917 (class 2606 OID 41592)
-- Name: customers customers_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_unique UNIQUE (phone);


--
-- TOC entry 3960 (class 2606 OID 41673)
-- Name: donations donations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_pkey PRIMARY KEY (id);


--
-- TOC entry 3919 (class 2606 OID 41594)
-- Name: gallary gallary_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gallary
    ADD CONSTRAINT gallary_pk PRIMARY KEY (id);


--
-- TOC entry 3923 (class 2606 OID 41596)
-- Name: home_slides home_slides_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.home_slides
    ADD CONSTRAINT home_slides_pkey PRIMARY KEY (id);


--
-- TOC entry 3926 (class 2606 OID 41598)
-- Name: impact_stats impact_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.impact_stats
    ADD CONSTRAINT impact_stats_pkey PRIMARY KEY (id);


--
-- TOC entry 3929 (class 2606 OID 41600)
-- Name: noncash_submissions noncash_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.noncash_submissions
    ADD CONSTRAINT noncash_submissions_pkey PRIMARY KEY (id);


--
-- TOC entry 3931 (class 2606 OID 41602)
-- Name: otp otp_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp
    ADD CONSTRAINT otp_pk PRIMARY KEY (id);


--
-- TOC entry 3933 (class 2606 OID 41604)
-- Name: panel_sessions panel_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.panel_sessions
    ADD CONSTRAINT panel_sessions_pkey PRIMARY KEY (id);


--
-- TOC entry 3935 (class 2606 OID 41606)
-- Name: panel_sessions panel_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.panel_sessions
    ADD CONSTRAINT panel_sessions_token_hash_key UNIQUE (token_hash);


--
-- TOC entry 3939 (class 2606 OID 41608)
-- Name: panel_users panel_users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.panel_users
    ADD CONSTRAINT panel_users_pkey PRIMARY KEY (id);


--
-- TOC entry 3941 (class 2606 OID 41610)
-- Name: poyesh poyesh_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.poyesh
    ADD CONSTRAINT poyesh_pk PRIMARY KEY (id);


--
-- TOC entry 3945 (class 2606 OID 41612)
-- Name: poyesh poyesh_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.poyesh
    ADD CONSTRAINT poyesh_unique UNIQUE (serial);


--
-- TOC entry 3947 (class 2606 OID 41614)
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- TOC entry 3950 (class 2606 OID 41616)
-- Name: products products_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_slug_key UNIQUE (slug);


--
-- TOC entry 3952 (class 2606 OID 41618)
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- TOC entry 3955 (class 2606 OID 41620)
-- Name: programs programs_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_slug_key UNIQUE (slug);


--
-- TOC entry 3971 (class 2606 OID 49486)
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- TOC entry 3966 (class 2606 OID 49453)
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (id);


--
-- TOC entry 3894 (class 1259 OID 41621)
-- Name: articles_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX articles_public_idx ON public.articles USING btree (published_at DESC, id DESC) WHERE (status = 'published'::text);


--
-- TOC entry 3897 (class 1259 OID 41622)
-- Name: auth_otps_phone_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX auth_otps_phone_created_idx ON public.auth_otps USING btree (phone, created_at DESC);


--
-- TOC entry 3900 (class 1259 OID 41623)
-- Name: campaigns_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX campaigns_public_idx ON public.campaigns USING btree (lower((status)::text), start_date DESC, id DESC);


--
-- TOC entry 3901 (class 1259 OID 41624)
-- Name: campaigns_slug_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX campaigns_slug_idx ON public.campaigns USING btree (slug);


--
-- TOC entry 3904 (class 1259 OID 41625)
-- Name: contact_messages_inbox_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX contact_messages_inbox_idx ON public.contact_messages USING btree (status, created_at DESC);


--
-- TOC entry 3907 (class 1259 OID 41626)
-- Name: customer_sessions_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX customer_sessions_active_idx ON public.customer_sessions USING btree (customer_id, expires_at DESC) WHERE (revoked_at IS NULL);


--
-- TOC entry 3910 (class 1259 OID 41627)
-- Name: customer_sessions_token_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX customer_sessions_token_active_idx ON public.customer_sessions USING btree (token_hash, expires_at) WHERE (revoked_at IS NULL);


--
-- TOC entry 3913 (class 1259 OID 41628)
-- Name: customers_email_unique_ci; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX customers_email_unique_ci ON public.customers USING btree (lower(email)) WHERE (email IS NOT NULL);


--
-- TOC entry 3956 (class 1259 OID 49436)
-- Name: donations_activity_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX donations_activity_created_idx ON public.donations USING btree (activity_kind, activity_id, created_at DESC);


--
-- TOC entry 3957 (class 1259 OID 41689)
-- Name: donations_campaign_confirmed_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX donations_campaign_confirmed_idx ON public.donations USING btree (campaign_id, confirmed_at DESC) WHERE ((campaign_id IS NOT NULL) AND (status = 'confirmed'::text));


--
-- TOC entry 3958 (class 1259 OID 41691)
-- Name: donations_customer_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX donations_customer_created_idx ON public.donations USING btree (customer_id, created_at DESC) WHERE (customer_id IS NOT NULL);


--
-- TOC entry 3961 (class 1259 OID 41690)
-- Name: donations_poyesh_confirmed_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX donations_poyesh_confirmed_idx ON public.donations USING btree (poyesh_id, confirmed_at DESC) WHERE ((poyesh_id IS NOT NULL) AND (status = 'confirmed'::text));


--
-- TOC entry 3962 (class 1259 OID 41692)
-- Name: donations_status_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX donations_status_created_idx ON public.donations USING btree (status, created_at DESC);


--
-- TOC entry 3920 (class 1259 OID 41629)
-- Name: gallary_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX gallary_public_idx ON public.gallary USING btree (lower((status)::text), id DESC);


--
-- TOC entry 3921 (class 1259 OID 41630)
-- Name: home_slides_active_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX home_slides_active_order_idx ON public.home_slides USING btree (sort_order, id) WHERE (is_active = true);


--
-- TOC entry 3924 (class 1259 OID 41631)
-- Name: impact_stats_active_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX impact_stats_active_order_idx ON public.impact_stats USING btree (sort_order, id) WHERE (is_active = true);


--
-- TOC entry 3927 (class 1259 OID 41632)
-- Name: noncash_submissions_inbox_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX noncash_submissions_inbox_idx ON public.noncash_submissions USING btree (status, created_at DESC);


--
-- TOC entry 3936 (class 1259 OID 41633)
-- Name: panel_sessions_user_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX panel_sessions_user_active_idx ON public.panel_sessions USING btree (user_id, expires_at DESC) WHERE (revoked_at IS NULL);


--
-- TOC entry 3937 (class 1259 OID 41634)
-- Name: panel_users_email_unique_ci; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX panel_users_email_unique_ci ON public.panel_users USING btree (lower(email));


--
-- TOC entry 3942 (class 1259 OID 41635)
-- Name: poyesh_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX poyesh_public_idx ON public.poyesh USING btree (lower(status), id DESC);


--
-- TOC entry 3943 (class 1259 OID 41636)
-- Name: poyesh_slug_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX poyesh_slug_idx ON public.poyesh USING btree (slug);


--
-- TOC entry 3948 (class 1259 OID 41637)
-- Name: products_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX products_public_idx ON public.products USING btree (sort_order, created_at DESC) WHERE (status = 'published'::text);


--
-- TOC entry 3953 (class 1259 OID 41638)
-- Name: programs_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX programs_public_idx ON public.programs USING btree (sort_order, published_at DESC) WHERE (status = 'published'::text);


--
-- TOC entry 3969 (class 1259 OID 49497)
-- Name: reviews_campaign_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX reviews_campaign_created_idx ON public.reviews USING btree (campaign_id, created_at DESC) WHERE (campaign_id IS NOT NULL);


--
-- TOC entry 3972 (class 1259 OID 49498)
-- Name: reviews_poyesh_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX reviews_poyesh_created_idx ON public.reviews USING btree (poyesh_id, created_at DESC) WHERE (poyesh_id IS NOT NULL);


--
-- TOC entry 3973 (class 1259 OID 49499)
-- Name: reviews_status_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX reviews_status_created_idx ON public.reviews USING btree (status, created_at DESC);


--
-- TOC entry 3963 (class 1259 OID 49465)
-- Name: transactions_campaign_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX transactions_campaign_created_idx ON public.transactions USING btree (campaign_id, created_at DESC) WHERE (campaign_id IS NOT NULL);


--
-- TOC entry 3964 (class 1259 OID 49464)
-- Name: transactions_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX transactions_created_at_idx ON public.transactions USING btree (created_at DESC);


--
-- TOC entry 3967 (class 1259 OID 49466)
-- Name: transactions_poyesh_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX transactions_poyesh_created_idx ON public.transactions USING btree (poyesh_id, created_at DESC) WHERE (poyesh_id IS NOT NULL);


--
-- TOC entry 3968 (class 1259 OID 49467)
-- Name: transactions_status_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX transactions_status_created_idx ON public.transactions USING btree (status, created_at DESC);


--
-- TOC entry 3974 (class 2606 OID 41639)
-- Name: customer_sessions customer_sessions_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer_sessions
    ADD CONSTRAINT customer_sessions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- TOC entry 3976 (class 2606 OID 41679)
-- Name: donations donations_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE SET NULL;


--
-- TOC entry 3977 (class 2606 OID 41674)
-- Name: donations donations_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE SET NULL;


--
-- TOC entry 3978 (class 2606 OID 41684)
-- Name: donations donations_poyesh_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_poyesh_id_fkey FOREIGN KEY (poyesh_id) REFERENCES public.poyesh(id) ON DELETE SET NULL;


--
-- TOC entry 3975 (class 2606 OID 41644)
-- Name: panel_sessions panel_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.panel_sessions
    ADD CONSTRAINT panel_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.panel_users(id) ON DELETE CASCADE;


--
-- TOC entry 3981 (class 2606 OID 49487)
-- Name: reviews reviews_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE RESTRICT;


--
-- TOC entry 3982 (class 2606 OID 49492)
-- Name: reviews reviews_poyesh_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_poyesh_id_fkey FOREIGN KEY (poyesh_id) REFERENCES public.poyesh(id) ON DELETE RESTRICT;


--
-- TOC entry 3979 (class 2606 OID 49454)
-- Name: transactions transactions_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE RESTRICT;


--
-- TOC entry 3980 (class 2606 OID 49459)
-- Name: transactions transactions_poyesh_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_poyesh_id_fkey FOREIGN KEY (poyesh_id) REFERENCES public.poyesh(id) ON DELETE RESTRICT;


-- Completed on 2026-12-16 20:42:20 +0330

--
-- PostgreSQL database dump complete
--

\unrestrict B7Q6itzs7zfvDldpj6DwpYA7Wv9DBRFvMKdKpQ0qs6D8RHycQR6ekR5RiYyFzIZ

