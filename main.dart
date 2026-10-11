import 'package:flutter/material.dart';

void main() => runApp(const AguDataApp());

const navy = Color(0xFF071D36);
const navyCard = Color(0xFF102E4C);
const green = Color(0xFF13B86B);
const pale = Color(0xFFF3F7FA);

class AguDataApp extends StatelessWidget {
  const AguDataApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'A G U DATA',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: pale,
        colorScheme: ColorScheme.fromSeed(seedColor: green, primary: green),
        appBarTheme: const AppBarTheme(
          backgroundColor: navy, foregroundColor: Colors.white,
          centerTitle: false, elevation: 0,
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true, fillColor: Colors.white,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: BorderSide.none,
          ),
        ),
      ),
      home: const HomePage(),
    );
  }
}

class ServiceItem {
  final String title;
  final IconData icon;
  final String description;
  const ServiceItem(this.title, this.icon, this.description);
}

const services = [
  ServiceItem('Data', Icons.network_cell, 'Mobile data bundles'),
  ServiceItem('Airtime', Icons.phone_android, 'Recharge a phone number'),
  ServiceItem('E-PINs', Icons.confirmation_number_outlined, 'Supported recharge PINs'),
  ServiceItem('Electricity', Icons.bolt, 'Prepaid or postpaid bills'),
  ServiceItem('Cable TV', Icons.live_tv, 'TV subscription renewal'),
  ServiceItem('Airtime to Cash', Icons.currency_exchange, 'Submit a conversion request'),
];

class DemoTransaction {
  final String service, reference, status, amount;
  final DateTime createdAt;
  DemoTransaction(this.service, this.reference, this.status, this.amount,
      this.createdAt);
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});
  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int tab = 0;
  final List<DemoTransaction> transactions = [];

  @override
  Widget build(BuildContext context) {
    final pages = [
      _dashboard(),
      _transactions(),
      _account(),
    ];
    return Scaffold(
      appBar: AppBar(
        title: const Row(children: [
          Icon(Icons.bolt, color: green, size: 28),
          SizedBox(width: 8),
          Text('A G U DATA', style: TextStyle(fontWeight: FontWeight.w800)),
        ]),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 14, top: 14, bottom: 14),
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.orange.shade100,
              borderRadius: BorderRadius.circular(20),
            ),
            child: const Text('DEMO', style: TextStyle(
              color: Color(0xFF8A4B00), fontWeight: FontWeight.bold, fontSize: 11)),
          ),
        ],
      ),
      body: pages[tab],
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (v) => setState(() => tab = v),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.receipt_long_outlined), label: 'Transactions'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Account'),
        ],
      ),
    );
  }

  Widget _dashboard() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [navy, Color(0xFF145B52)]),
            borderRadius: BorderRadius.circular(24),
          ),
          child: const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('SMART. AFFORDABLE. RELIABLE.',
                style: TextStyle(color: Color(0xFFB7D6E7), fontSize: 11, letterSpacing: 1.1)),
              SizedBox(height: 12),
              Text('One app for your\nessential digital services.',
                style: TextStyle(color: Colors.white, fontSize: 25, height: 1.2, fontWeight: FontWeight.w800)),
              SizedBox(height: 16),
              Row(children: [
                Icon(Icons.shield_outlined, color: green, size: 18),
                SizedBox(width: 7),
                Expanded(child: Text('Prototype mode — no real payments',
                  style: TextStyle(color: Colors.white70, fontSize: 12))),
              ]),
            ],
          ),
        ),
        const SizedBox(height: 22),
        const Text('Services', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: navy)),
        const SizedBox(height: 12),
        GridView.builder(
          itemCount: services.length,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2, crossAxisSpacing: 12, mainAxisSpacing: 12, childAspectRatio: 1.12),
          itemBuilder: (context, index) {
            final item = services[index];
            return InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: () => _openService(item),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFE1EAF0))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    Container(width: 44, height: 44,
                      decoration: BoxDecoration(color: const Color(0xFFE4F8EE), borderRadius: BorderRadius.circular(14)),
                      child: Icon(item.icon, color: const Color(0xFF087B49), size: 25)),
                    Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(item.title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: navy)),
                      const SizedBox(height: 4),
                      Text(item.description, style: const TextStyle(color: Colors.blueGrey, fontSize: 11)),
                    ]),
                  ]),
              ),
            );
          },
        ),
        const SizedBox(height: 20),
        Container(
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(color: const Color(0xFFE6F1FB), borderRadius: BorderRadius.circular(16)),
          child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Icon(Icons.info_outline, color: navy),
            SizedBox(width: 10),
            Expanded(child: Text('Prices, wallet funding and provider delivery are not connected yet. Demo submissions only create local test records.',
              style: TextStyle(color: navy, fontSize: 12, height: 1.4))),
          ]),
        ),
      ],
    );
  }

  void _openService(ServiceItem item) {
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => ServiceFormPage(
        service: item,
        onSubmit: (amount, recipient) {
          final ref = 'DEMO-${DateTime.now().millisecondsSinceEpoch}';
          setState(() => transactions.insert(0, DemoTransaction(
            item.title, ref, 'DEMO ONLY — NOT SENT', amount, DateTime.now())));
          Navigator.of(context).pop();
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Demo record created. No service was purchased.')));
        },
      ),
    ));
  }

  Widget _transactions() {
    if (transactions.isEmpty) {
      return const Center(child: Padding(
        padding: EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.receipt_long_outlined, size: 56, color: Colors.blueGrey),
          SizedBox(height: 12),
          Text('No demo transactions yet', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          SizedBox(height: 6),
          Text('Try a service from Home. It will create a clearly labelled local test record.',
            textAlign: TextAlign.center, style: TextStyle(color: Colors.blueGrey)),
        ]),
      ));
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: transactions.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, i) {
        final t = transactions[i];
        return Container(
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
          child: Row(children: [
            const CircleAvatar(backgroundColor: Color(0xFFE4F8EE), child: Icon(Icons.receipt, color: green)),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t.service, style: const TextStyle(fontWeight: FontWeight.bold)),
              Text(t.reference, style: const TextStyle(fontSize: 11, color: Colors.blueGrey)),
              Text(t.status, style: const TextStyle(fontSize: 11, color: Color(0xFF9B5A00), fontWeight: FontWeight.bold)),
            ])),
            Text('₦${t.amount}', style: const TextStyle(fontWeight: FontWeight.w800, color: navy)),
          ]),
        );
      },
    );
  }

  Widget _account() => ListView(padding: const EdgeInsets.all(16), children: [
    const CircleAvatar(radius: 36, backgroundColor: navy, child: Icon(Icons.person, color: Colors.white, size: 36)),
    const SizedBox(height: 12),
    const Center(child: Text('A G U DATA Customer', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800))),
    const Center(child: Text('Account authentication will be added in the backend phase.', textAlign: TextAlign.center,
      style: TextStyle(color: Colors.blueGrey))),
    const SizedBox(height: 20),
    const _InfoTile(icon: Icons.lock_outline, title: 'Security', detail: 'Authentication and transaction PIN not connected yet.'),
    const _InfoTile(icon: Icons.account_balance_wallet_outlined, title: 'Wallet', detail: 'No real balance is shown or stored in this prototype.'),
    const _InfoTile(icon: Icons.support_agent, title: 'Support', detail: 'Support contact will be configured before launch.'),
  ]);
}

class _InfoTile extends StatelessWidget {
  final IconData icon;
  final String title, detail;
  const _InfoTile({required this.icon, required this.title, required this.detail});
  @override
  Widget build(BuildContext context) => Card(
    color: Colors.white, elevation: 0, margin: const EdgeInsets.only(bottom: 10),
    child: ListTile(leading: Icon(icon, color: green), title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
      subtitle: Text(detail)),
  );
}

class ServiceFormPage extends StatefulWidget {
  final ServiceItem service;
  final void Function(String amount, String recipient) onSubmit;
  const ServiceFormPage({super.key, required this.service, required this.onSubmit});
  @override
  State<ServiceFormPage> createState() => _ServiceFormPageState();
}

class _ServiceFormPageState extends State<ServiceFormPage> {
  final amount = TextEditingController();
  final recipient = TextEditingController();
  String network = 'MTN';
  @override
  void dispose() { amount.dispose(); recipient.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    final isCash = widget.service.title == 'Airtime to Cash';
    return Scaffold(
      appBar: AppBar(title: Text(widget.service.title)),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        Container(padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: const Color(0xFFFFF1D9), borderRadius: BorderRadius.circular(16)),
          child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Icon(Icons.warning_amber_rounded, color: Color(0xFF9B5A00)),
            SizedBox(width: 9),
            Expanded(child: Text('DEMO MODE: submitting this form will not send airtime, deliver data, issue a token or move money.',
              style: TextStyle(color: Color(0xFF754500), fontWeight: FontWeight.w600))),
          ]),
        ),
        const SizedBox(height: 20),
        if (widget.service.title == 'Data' || widget.service.title == 'Airtime' || isCash) ...[
          const Text('Network', style: TextStyle(fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            value: network, decoration: const InputDecoration(),
            items: const ['MTN', 'Airtel', 'Glo', '9mobile'].map((n) => DropdownMenuItem(value: n, child: Text(n))).toList(),
            onChanged: (v) => setState(() => network = v ?? 'MTN'),
          ),
          const SizedBox(height: 14),
        ],
        Text(isCash ? 'Airtime amount (₦)' : 'Amount (₦)', style: const TextStyle(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        TextField(controller: amount, keyboardType: TextInputType.number,
          decoration: const InputDecoration(hintText: 'e.g. 100', prefixText: '₦ ')),
        const SizedBox(height: 14),
        Text(isCash ? 'Phone number / conversion details' : 'Recipient / meter / smartcard number',
          style: const TextStyle(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        TextField(controller: recipient, decoration: const InputDecoration(hintText: 'Enter details for test record')),
        const SizedBox(height: 24),
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: green, foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(vertical: 16)),
          onPressed: () {
            final parsed = double.tryParse(amount.text.trim());
            if (parsed == null || parsed <= 0 || recipient.text.trim().isEmpty) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Enter a positive amount and recipient details.')));
              return;
            }
            widget.onSubmit(parsed.toStringAsFixed(2), recipient.text.trim());
          },
          icon: const Icon(Icons.science_outlined),
          label: const Text('Create DEMO record — no payment', style: TextStyle(fontWeight: FontWeight.bold)),
        ),
      ]),
    );
  }
}
