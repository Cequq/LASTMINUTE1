-- ============================================================
-- Хамгаалалтад зориулсан туршилтын 3 эрх
-- ------------------------------------------------------------
-- 1) Supabase → Authentication → Users → Add user → Create new user
--    дээр доорх 3 имэйлийг үүсгэнэ («Auto Confirm User»-ийг чагтлана,
--    нууц үг 6-аас доошгүй тэмдэгт):
--      admin@lastminute.mn     — Админ
--      partner@lastminute.mn   — Хамтрагч (Dodo Pizza)
--      user@lastminute.mn      — Энгийн хэрэглэгч
--    (Сайт дээрээс бүртгүүлсэн бол доорх 1-р хэсэг имэйлийг баталгаажуулна.)
-- 2) Энэ файлыг SQL Editor дээр бүтнээр нь ажиллуулна.
-- ============================================================

-- 1. Имэйл баталгаажуулалт (сайтаар бүртгүүлсэн үед)
update auth.users
   set email_confirmed_at = coalesce(email_confirmed_at, now())
 where email in ('admin@lastminute.mn', 'partner@lastminute.mn', 'user@lastminute.mn');

-- 2. Профайл байхгүй бол үүсгэж, эрхийг тохируулна
insert into public.profiles (id, full_name, role)
select u.id,
       case u.email when 'admin@lastminute.mn' then 'Админ'
                    when 'partner@lastminute.mn' then 'Dodo Pizza менежер'
                    else 'Туршилтын хэрэглэгч' end,
       case u.email when 'admin@lastminute.mn' then 'admin'
                    when 'partner@lastminute.mn' then 'business'
                    else 'user' end
  from auth.users u
 where u.email in ('admin@lastminute.mn', 'partner@lastminute.mn', 'user@lastminute.mn')
on conflict (id) do update set role = excluded.role;

-- 3. Хамтрагчийг «Dodo Pizza»-гийн эзэн болгоно
update public.businesses
   set owner_id = (select id from auth.users where email = 'partner@lastminute.mn')
 where name = 'Dodo Pizza';

-- 4. Шалгах: 3 мөр, бүгд баталгаажсан, зөв эрхтэй байх ёстой
select u.email, u.email_confirmed_at is not null as confirmed, p.role
  from auth.users u join public.profiles p on p.id = u.id
 where u.email in ('admin@lastminute.mn', 'partner@lastminute.mn', 'user@lastminute.mn');
