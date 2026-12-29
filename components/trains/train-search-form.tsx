"use client";

import { useRef } from "react";
import Link from "next/link";

type StationOption = { station_code: string; name_bn: string; name_en: string };
type Props = {
  query: string;
  from: string;
  to: string;
  date: string;
  stations: StationOption[];
};

export default function TrainSearchForm({ query, from, to, date, stations }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const options = stations.map((station) => ({
    value: station.name_bn,
    label: `${station.name_bn} · ${station.name_en} · ${station.station_code}`,
  }));
  return (
    <form ref={formRef} action="/trains" method="get" className="directory-search">
      <label htmlFor="train-query">ট্রেনের নাম বা নম্বর</label>
      <div className="directory-search-row">
        <input id="train-query" name="q" defaultValue={query} placeholder="যেমন: তিস্তা বা ৭০৭" />
        <input name="from" list="railway-stations" defaultValue={from} placeholder="শুরুর স্টেশন লিখুন বা বাছাই করুন" aria-label="শুরুর স্টেশন" autoComplete="off" />
        <input name="to" list="railway-stations" defaultValue={to} placeholder="গন্তব্য স্টেশন লিখুন বা বাছাই করুন" aria-label="গন্তব্য স্টেশন" autoComplete="off" />
        <datalist id="railway-stations">
          {options.map((option, index) => <option key={stations[index].station_code} value={option.value} label={option.label} />)}
        </datalist>
        <label className="sr-only" htmlFor="journey-date">যাত্রার তারিখ</label>
        <input id="journey-date" name="date" type="date" defaultValue={date} aria-label="যাত্রার তারিখ" onChange={() => formRef.current?.requestSubmit()} />
        <button className="button button-primary" type="submit">অনুসন্ধান</button>
        {(query || from || to || date) ? <Link className="button button-quiet" href="/trains">মুছুন</Link> : null}
      </div>
      <p className="directory-card-note">স্টেশনের নাম লিখলে তালিকা থেকে বেছে নিতে পারবেন। তারিখ নির্বাচন করলেই ফলাফল আপডেট হবে।</p>
    </form>
  );
}
