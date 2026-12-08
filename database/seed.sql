--
-- PostgreSQL database dump
--

\restrict UuOAIV3hNFcRhmJWooZdNpE8GW9jht2Xu9Y5gP10oJHnJNwctEqNq830ctL2k3j

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)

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
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.users VALUES (8, 'admin@eltarugo.cl', 'Admin El Tarugo', '$2b$10$U9HCoJle02dGS.7KNNQMS.2fO5h/YSRmjUnkgAD.VQv3RQOJQpo6K', '11.111.111-1', '+56911111111', '2026-12-07', 1, true);
INSERT INTO public.users VALUES (9, 'cliente@eltarugo.cl', 'Cliente Prueba', '$2b$10$xgPN8nQ7sd4Uw3kkBqOU7uWm564FDpqdVbEb/guH31MzFDMXpLLSy', '22.222.222-2', '+56922222222', '2026-12-07', 2, true);
INSERT INTO public.users VALUES (10, 'contratista@eltarugo.cl', 'Constructora Norte Ltda', '$2b$10$nBiM0bb4PtvyCY8EgUCPle/zuZS3hMqHvr/M1uWfU8lptsP5vRcPG', '76.333.333-3', '+56933333333', '2026-12-07', 3, true);
INSERT INTO public.users VALUES (11, 'vendedor@eltarugo.cl', 'Vendedor Mostrador', '$2b$10$n/HDWfXijjtY4mV0BiOVkuK91mkja3xb.78mrsEpxMA.friRBwQB.', '44.444.444-4', '+56944444444', '2026-12-07', 4, true);


--
-- Data for Name: carrito; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: categoria; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.categoria VALUES (1, 'Materiales', true);
INSERT INTO public.categoria VALUES (2, 'Herramientas', true);
INSERT INTO public.categoria VALUES (3, 'Gasfitería', true);
INSERT INTO public.categoria VALUES (4, 'Electricidad', true);


--
-- Data for Name: subcategoria; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.subcategoria VALUES (1, 1, 'Obra Gruesa', true);
INSERT INTO public.subcategoria VALUES (2, 2, 'Eléctricas', true);
INSERT INTO public.subcategoria VALUES (3, 3, 'Tuberías y Llaves', true);
INSERT INTO public.subcategoria VALUES (4, 2, 'Manuales', true);
INSERT INTO public.subcategoria VALUES (5, 4, 'Iluminación y Cables', true);


--
-- Data for Name: producto; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.producto VALUES (1, 'MAT001', 1, 1, 'Cemento Especial 25 kg', 'Saco de cemento multipropósito', 'Melón', 'saco', 3800.00, 5490.00, 60, 15, true, NULL);
INSERT INTO public.producto VALUES (2, 'HER002', 2, 2, 'Taladro Percutor 650W', 'Velocidad variable y reversa', 'Makita', 'unidad', 42000.00, 59990.00, 3, 5, true, NULL);
INSERT INTO public.producto VALUES (3, 'GAS001', 3, 3, 'Llave de Paso 1/2 pulgada', 'Válvula de bola en bronce', 'Nibsa', 'unidad', 4500.00, 7990.00, 18, 5, true, NULL);
INSERT INTO public.producto VALUES (4, 'HER001', 2, 4, 'Martillo Carpintero 16 oz', 'Mango ergonómico fibra de vidrio', 'Stanley', 'unidad', 6500.00, 9990.00, 25, 5, true, NULL);
INSERT INTO public.producto VALUES (5, 'ELE001', 4, 5, 'Cable Eléctrico 2.5 mm 100m', 'Rollo de cobre aislado THHN', 'Cocesa', 'rollo', 28000.00, 39990.00, 2, 4, true, NULL);


--
-- Data for Name: carrito_item; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: direccion; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: pedido; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: detalle_pedido; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: pago; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.roles VALUES (1, 'Administrador');
INSERT INTO public.roles VALUES (2, 'Cliente');
INSERT INTO public.roles VALUES (3, 'Contratista');
INSERT INTO public.roles VALUES (4, 'Vendedor');


--
-- Name: carrito_id_carrito_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.carrito_id_carrito_seq', 1, false);


--
-- Name: carrito_item_id_carrito_item_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.carrito_item_id_carrito_item_seq', 1, false);


--
-- Name: categoria_id_categoria_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categoria_id_categoria_seq', 4, true);


--
-- Name: detalle_pedido_id_detalle_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.detalle_pedido_id_detalle_seq', 1, false);


--
-- Name: direccion_id_direccion_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.direccion_id_direccion_seq', 1, false);


--
-- Name: pago_id_pago_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pago_id_pago_seq', 1, false);


--
-- Name: pedido_id_pedido_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedido_id_pedido_seq', 1, false);


--
-- Name: producto_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.producto_id_seq', 5, true);


--
-- Name: roles_id_rol_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_id_rol_seq', 4, true);


--
-- Name: subcategoria_id_subcategoria_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.subcategoria_id_subcategoria_seq', 5, true);


--
-- Name: users_id_user_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_user_seq', 11, true);


--
-- PostgreSQL database dump complete
--

\unrestrict UuOAIV3hNFcRhmJWooZdNpE8GW9jht2Xu9Y5gP10oJHnJNwctEqNq830ctL2k3j

