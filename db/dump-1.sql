--
-- PostgreSQL database dump
--

\restrict ehA2ej38c6S4fvkrcRUQKlZZWpeX4had1l2qijVT3eF6m3MVBFG3BBiJbmt0Qtu

-- Dumped from database version 18.7 (Debian 18.7-1)
-- Dumped by pg_dump version 18.7 (Debian 18.7-1)

-- Started on 2026-12-07 12:57:23 UTC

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
-- TOC entry 2 (class 3079 OID 24979)
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- TOC entry 3724 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 230 (class 1259 OID 25026)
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
-- TOC entry 235 (class 1259 OID 25172)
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
-- TOC entry 221 (class 1259 OID 24599)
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
-- TOC entry 220 (class 1259 OID 24598)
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
-- TOC entry 3725 (class 0 OID 0)
-- Dependencies: 220
-- Name: campains_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.campains_id_seq OWNED BY public.campaigns.id;


--
-- TOC entry 237 (class 1259 OID 25213)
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
-- TOC entry 236 (class 1259 OID 25190)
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
-- TOC entry 229 (class 1259 OID 24964)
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
-- TOC entry 228 (class 1259 OID 24963)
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
-- TOC entry 3726 (class 0 OID 0)
-- Dependencies: 228
-- Name: customers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.customers_id_seq OWNED BY public.customers.id;


--
-- TOC entry 225 (class 1259 OID 24926)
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
-- TOC entry 224 (class 1259 OID 24925)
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
-- TOC entry 3727 (class 0 OID 0)
-- Dependencies: 224
-- Name: gallary_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.gallary_id_seq OWNED BY public.gallary.id;


--
-- TOC entry 233 (class 1259 OID 25126)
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
-- TOC entry 234 (class 1259 OID 25152)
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
-- TOC entry 238 (class 1259 OID 25234)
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
-- TOC entry 227 (class 1259 OID 24946)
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
-- TOC entry 226 (class 1259 OID 24945)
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
-- TOC entry 3728 (class 0 OID 0)
-- Dependencies: 226
-- Name: otp_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.otp_id_seq OWNED BY public.otp.id;


--
-- TOC entry 223 (class 1259 OID 24909)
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
-- TOC entry 222 (class 1259 OID 24908)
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
-- TOC entry 3729 (class 0 OID 0)
-- Dependencies: 222
-- Name: poyesh_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.poyesh_id_seq OWNED BY public.poyesh.id;


--
-- TOC entry 231 (class 1259 OID 25056)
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
-- TOC entry 232 (class 1259 OID 25096)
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
-- TOC entry 3420 (class 2604 OID 24602)
-- Name: campaigns id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.campaigns ALTER COLUMN id SET DEFAULT nextval('public.campains_id_seq'::regclass);


--
-- TOC entry 3428 (class 2604 OID 24967)
-- Name: customers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers ALTER COLUMN id SET DEFAULT nextval('public.customers_id_seq'::regclass);


--
-- TOC entry 3425 (class 2604 OID 24929)
-- Name: gallary id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gallary ALTER COLUMN id SET DEFAULT nextval('public.gallary_id_seq'::regclass);


--
-- TOC entry 3427 (class 2604 OID 24949)
-- Name: otp id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp ALTER COLUMN id SET DEFAULT nextval('public.otp_id_seq'::regclass);


--
-- TOC entry 3423 (class 2604 OID 24912)
-- Name: poyesh id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.poyesh ALTER COLUMN id SET DEFAULT nextval('public.poyesh_id_seq'::regclass);


--
-- TOC entry 3710 (class 0 OID 25026)
-- Dependencies: 230
-- Data for Name: articles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.articles (id, slug, title, category, excerpt, body, image_url, image_alt, status, published_at, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 3715 (class 0 OID 25172)
-- Dependencies: 235
-- Data for Name: auth_otps; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.auth_otps (id, phone, code_hash, expires_at, consumed_at, attempt_count, created_at) FROM stdin;
\.


--
-- TOC entry 3701 (class 0 OID 24599)
-- Dependencies: 221
-- Data for Name: campaigns; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.campaigns (id, name, "desc", target, donated, start_date, end_date, status, slug, img) FROM stdin;
\.


--
-- TOC entry 3717 (class 0 OID 25213)
-- Dependencies: 237
-- Data for Name: contact_messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.contact_messages (id, name, email, subject, body, status, created_at) FROM stdin;
\.


--
-- TOC entry 3716 (class 0 OID 25190)
-- Dependencies: 236
-- Data for Name: customer_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customer_sessions (id, customer_id, token_hash, expires_at, revoked_at, created_at) FROM stdin;
\.


--
-- TOC entry 3709 (class 0 OID 24964)
-- Dependencies: 229
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customers (id, phone, red_date, status, sub, full_name, email, updated_at) FROM stdin;
\.


--
-- TOC entry 3705 (class 0 OID 24926)
-- Dependencies: 225
-- Data for Name: gallary; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.gallary (id, title, "desc", link, status, views) FROM stdin;
\.


--
-- TOC entry 3713 (class 0 OID 25126)
-- Dependencies: 233
-- Data for Name: home_slides; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.home_slides (id, title, category, description, image_url, image_alt, link_url, action_label, sort_order, is_active, starts_at, ends_at, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 3714 (class 0 OID 25152)
-- Dependencies: 234
-- Data for Name: impact_stats; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.impact_stats (id, label, value, suffix, sort_order, is_active, source_note, updated_at) FROM stdin;
\.


--
-- TOC entry 3718 (class 0 OID 25234)
-- Dependencies: 238
-- Data for Name: noncash_submissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.noncash_submissions (id, kind, category, name, phone, location, details, availability, status, created_at) FROM stdin;
\.


--
-- TOC entry 3707 (class 0 OID 24946)
-- Dependencies: 227
-- Data for Name: otp; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.otp (id, phone, code, status) FROM stdin;
\.


--
-- TOC entry 3703 (class 0 OID 24909)
-- Dependencies: 223
-- Data for Name: poyesh; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.poyesh (id, title, "desc", status, serial, slug, img) FROM stdin;
\.


--
-- TOC entry 3711 (class 0 OID 25056)
-- Dependencies: 231
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (id, slug, name, category, product_type, summary, description, features, image_url, image_alt, price_toman, status, options_schema, sort_order, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 3712 (class 0 OID 25096)
-- Dependencies: 232
-- Data for Name: programs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.programs (id, slug, title, category, summary, description, image_url, image_alt, status, sort_order, published_at, created_at, updated_at) FROM stdin;
\.


--
-- TOC entry 3730 (class 0 OID 0)
-- Dependencies: 220
-- Name: campains_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.campains_id_seq', 1, false);


--
-- TOC entry 3731 (class 0 OID 0)
-- Dependencies: 228
-- Name: customers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.customers_id_seq', 1, false);


--
-- TOC entry 3732 (class 0 OID 0)
-- Dependencies: 224
-- Name: gallary_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.gallary_id_seq', 1, false);


--
-- TOC entry 3733 (class 0 OID 0)
-- Dependencies: 226
-- Name: otp_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.otp_id_seq', 1, false);


--
-- TOC entry 3734 (class 0 OID 0)
-- Dependencies: 222
-- Name: poyesh_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.poyesh_id_seq', 1, false);


--
-- TOC entry 3517 (class 2606 OID 25052)
-- Name: articles articles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT articles_pkey PRIMARY KEY (id);


--
-- TOC entry 3520 (class 2606 OID 25054)
-- Name: articles articles_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT articles_slug_key UNIQUE (slug);


--
-- TOC entry 3539 (class 2606 OID 25188)
-- Name: auth_otps auth_otps_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auth_otps
    ADD CONSTRAINT auth_otps_pkey PRIMARY KEY (id);


--
-- TOC entry 3499 (class 2606 OID 24617)
-- Name: campaigns campains_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campains_pk PRIMARY KEY (id);


--
-- TOC entry 3548 (class 2606 OID 25232)
-- Name: contact_messages contact_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contact_messages
    ADD CONSTRAINT contact_messages_pkey PRIMARY KEY (id);


--
-- TOC entry 3542 (class 2606 OID 25203)
-- Name: customer_sessions customer_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer_sessions
    ADD CONSTRAINT customer_sessions_pkey PRIMARY KEY (id);


--
-- TOC entry 3545 (class 2606 OID 25205)
-- Name: customer_sessions customer_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer_sessions
    ADD CONSTRAINT customer_sessions_token_hash_key UNIQUE (token_hash);


--
-- TOC entry 3513 (class 2606 OID 24976)
-- Name: customers customers_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pk PRIMARY KEY (id);


--
-- TOC entry 3515 (class 2606 OID 24978)
-- Name: customers customers_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_unique UNIQUE (phone);


--
-- TOC entry 3507 (class 2606 OID 24938)
-- Name: gallary gallary_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.gallary
    ADD CONSTRAINT gallary_pk PRIMARY KEY (id);


--
-- TOC entry 3533 (class 2606 OID 25150)
-- Name: home_slides home_slides_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.home_slides
    ADD CONSTRAINT home_slides_pkey PRIMARY KEY (id);


--
-- TOC entry 3536 (class 2606 OID 25169)
-- Name: impact_stats impact_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.impact_stats
    ADD CONSTRAINT impact_stats_pkey PRIMARY KEY (id);


--
-- TOC entry 3551 (class 2606 OID 25259)
-- Name: noncash_submissions noncash_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.noncash_submissions
    ADD CONSTRAINT noncash_submissions_pkey PRIMARY KEY (id);


--
-- TOC entry 3510 (class 2606 OID 24957)
-- Name: otp otp_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.otp
    ADD CONSTRAINT otp_pk PRIMARY KEY (id);


--
-- TOC entry 3501 (class 2606 OID 24922)
-- Name: poyesh poyesh_pk; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.poyesh
    ADD CONSTRAINT poyesh_pk PRIMARY KEY (id);


--
-- TOC entry 3505 (class 2606 OID 24924)
-- Name: poyesh poyesh_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.poyesh
    ADD CONSTRAINT poyesh_unique UNIQUE (serial);


--
-- TOC entry 3522 (class 2606 OID 25092)
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- TOC entry 3525 (class 2606 OID 25094)
-- Name: products products_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_slug_key UNIQUE (slug);


--
-- TOC entry 3527 (class 2606 OID 25122)
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- TOC entry 3530 (class 2606 OID 25124)
-- Name: programs programs_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_slug_key UNIQUE (slug);


--
-- TOC entry 3518 (class 1259 OID 25055)
-- Name: articles_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX articles_public_idx ON public.articles USING btree (published_at DESC, id DESC) WHERE (status = 'published'::text);


--
-- TOC entry 3537 (class 1259 OID 25189)
-- Name: auth_otps_phone_created_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX auth_otps_phone_created_idx ON public.auth_otps USING btree (phone, created_at DESC);


--
-- TOC entry 3496 (class 1259 OID 25021)
-- Name: campaigns_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX campaigns_public_idx ON public.campaigns USING btree (lower((status)::text), start_date DESC, id DESC);


--
-- TOC entry 3497 (class 1259 OID 25022)
-- Name: campaigns_slug_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX campaigns_slug_idx ON public.campaigns USING btree (slug);


--
-- TOC entry 3546 (class 1259 OID 25233)
-- Name: contact_messages_inbox_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX contact_messages_inbox_idx ON public.contact_messages USING btree (status, created_at DESC);


--
-- TOC entry 3540 (class 1259 OID 25211)
-- Name: customer_sessions_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX customer_sessions_active_idx ON public.customer_sessions USING btree (customer_id, expires_at DESC) WHERE (revoked_at IS NULL);


--
-- TOC entry 3543 (class 1259 OID 25212)
-- Name: customer_sessions_token_active_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX customer_sessions_token_active_idx ON public.customer_sessions USING btree (token_hash, expires_at) WHERE (revoked_at IS NULL);


--
-- TOC entry 3511 (class 1259 OID 25171)
-- Name: customers_email_unique_ci; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX customers_email_unique_ci ON public.customers USING btree (lower(email)) WHERE (email IS NOT NULL);


--
-- TOC entry 3508 (class 1259 OID 25025)
-- Name: gallary_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX gallary_public_idx ON public.gallary USING btree (lower((status)::text), id DESC);


--
-- TOC entry 3531 (class 1259 OID 25151)
-- Name: home_slides_active_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX home_slides_active_order_idx ON public.home_slides USING btree (sort_order, id) WHERE (is_active = true);


--
-- TOC entry 3534 (class 1259 OID 25170)
-- Name: impact_stats_active_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX impact_stats_active_order_idx ON public.impact_stats USING btree (sort_order, id) WHERE (is_active = true);


--
-- TOC entry 3549 (class 1259 OID 25260)
-- Name: noncash_submissions_inbox_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX noncash_submissions_inbox_idx ON public.noncash_submissions USING btree (status, created_at DESC);


--
-- TOC entry 3502 (class 1259 OID 25023)
-- Name: poyesh_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX poyesh_public_idx ON public.poyesh USING btree (lower(status), id DESC);


--
-- TOC entry 3503 (class 1259 OID 25024)
-- Name: poyesh_slug_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX poyesh_slug_idx ON public.poyesh USING btree (slug);


--
-- TOC entry 3523 (class 1259 OID 25095)
-- Name: products_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX products_public_idx ON public.products USING btree (sort_order, created_at DESC) WHERE (status = 'published'::text);


--
-- TOC entry 3528 (class 1259 OID 25125)
-- Name: programs_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX programs_public_idx ON public.programs USING btree (sort_order, published_at DESC) WHERE (status = 'published'::text);


--
-- TOC entry 3552 (class 2606 OID 25206)
-- Name: customer_sessions customer_sessions_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer_sessions
    ADD CONSTRAINT customer_sessions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


-- Completed on 2026-12-07 12:57:23 UTC

--
-- PostgreSQL database dump complete
--

\unrestrict ehA2ej38c6S4fvkrcRUQKlZZWpeX4had1l2qijVT3eF6m3MVBFG3BBiJbmt0Qtu

